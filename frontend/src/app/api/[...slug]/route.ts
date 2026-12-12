import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { runAiTriage, runAiChatReply } from "@/lib/aiEngine";

const DEMO_USERS: Record<string, { password: string; role: "customer" | "admin"; name: string; email: string }> = {
  "pravin@gmail.com": { password: "Pravin123@", role: "customer", name: "Pravin", email: "Pravin@gmail.com" },
  "priya@gmail.com": { password: "Priya123@", role: "customer", name: "Priya Raman", email: "Priya@gmail.com" },
  "admin@gmail.com": { password: "Admin123@", role: "admin", name: "System Admin", email: "admin@gmail.com" },
};

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

async function notify(userEmail: string | null | undefined, title: string, message: string, type = "info") {
  if (!userEmail) return;
  try {
    await supabaseAdmin.from("notifications").insert({
      user_email: userEmail.trim(),
      title,
      message,
      type,
      is_read: false,
    });
  } catch {
    // Ignore if notifications table has not been migrated yet
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join("/");

  try {
    if (path === "health") {
      const { error } = await supabaseAdmin.from("bookings").select("id", { head: true, count: "exact" });
      return NextResponse.json({
        status: error ? "degraded" : "ok",
        backend: "Next.js + Supabase",
        database: error ? error.message : "connected",
      });
    }

    if (path === "bookings") {
      const email = req.nextUrl.searchParams.get("customer_email");
      let q = supabaseAdmin.from("bookings").select("*").order("id", { ascending: false });
      if (email) q = q.ilike("customer_email", email.trim());
      const [{ data: rows, error }, { data: execs }] = await Promise.all([
        q,
        supabaseAdmin.from("field_executives").select("id,name"),
      ]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      const execMap = new Map((execs || []).map((e) => [e.id, e.name]));
      return NextResponse.json((rows || []).map((b) => ({ ...b, executive_name: execMap.get(b.executive_id) || null })));
    }

    if (path === "tickets") {
      const { data, error } = await supabaseAdmin.from("tickets").select("*").order("id", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data || []);
    }

    if (path === "executives") {
      const { data, error } = await supabaseAdmin
        .from("field_executives")
        .select("id,name,email,phone,zone,skill_level,work_type,status,rating,jobs_today,lat,lng")
        .order("id", { ascending: true });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data || []);
    }

    if (path === "executives/recommend") {
      const skill = (req.nextUrl.searchParams.get("skill") || "L2 Hardware").toLowerCase();
      const { data, error } = await supabaseAdmin
        .from("field_executives")
        .select("id,name,email,phone,zone,skill_level,work_type,status,rating,jobs_today,lat,lng");
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      const ranked = (data || [])
        .map((ex, idx) => {
          const skillMatch = ex.skill_level.toLowerCase().includes(skill.slice(0, 2)) ? 25 : 8;
          const availBonus = ex.status === "available" ? 30 : ex.status === "busy" ? 10 : -40;
          const ratingPts = Math.round((ex.rating || 4.5) * 10);
          const aiScore = Math.max(20, Math.min(99, ratingPts + skillMatch + availBonus - (ex.jobs_today || 0) * 2));
          const distanceKm = Number((1.4 + idx * 1.1).toFixed(1));
          const etaMin = Math.round(distanceKm * 5 + 8);
          return { ...ex, distance_km: distanceKm, eta_min: etaMin, ai_score: aiScore };
        })
        .sort((a, b) => b.ai_score - a.ai_score);

      return NextResponse.json(ranked);
    }

    if (path === "devices") {
      const email = req.nextUrl.searchParams.get("owner_email");
      let q = supabaseAdmin.from("devices").select("*").order("id", { ascending: false });
      if (email) q = q.ilike("owner_email", email.trim());
      const { data, error } = await q;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data || []);
    }

    if (path === "analytics") {
      const [{ data: execs }, { data: bks }] = await Promise.all([
        supabaseAdmin.from("field_executives").select("zone,status"),
        supabaseAdmin.from("bookings").select("status"),
      ]);
      const zones: Record<string, { zone: string; total: number; online: number }> = {};
      for (const ex of execs || []) {
        if (!zones[ex.zone]) zones[ex.zone] = { zone: ex.zone, total: 0, online: 0 };
        zones[ex.zone].total += 1;
        if (ex.status !== "offline") zones[ex.zone].online += 1;
      }
      return NextResponse.json({
        total_bookings: (bks || []).length,
        completed: (bks || []).filter((b) => b.status === "Completed").length,
        unassigned: (bks || []).filter((b) => b.status === "Unassigned").length,
        zones: Object.values(zones),
      });
    }

    if (slug[0] === "chat" && slug[1]) {
      const { data, error } = await supabaseAdmin
        .from("chat_messages")
        .select("*")
        .eq("ticket_code", slug[1])
        .order("id", { ascending: true });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data || []);
    }

    if (path === "payments") {
      const { data, error } = await supabaseAdmin.from("payments").select("*").order("id", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data || []);
    }

    if (path === "reviews") {
      const { data, error } = await supabaseAdmin.from("service_reviews").select("*").order("id", { ascending: false });
      if (error) return NextResponse.json([]);
      return NextResponse.json(data || []);
    }

    if (path === "notifications") {
      const email = req.nextUrl.searchParams.get("email");
      let q = supabaseAdmin.from("notifications").select("*").order("id", { ascending: false }).limit(20);
      if (email) q = q.ilike("user_email", email.trim());
      const { data, error } = await q;
      if (error) return NextResponse.json([]);
      return NextResponse.json(data || []);
    }

    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ detail: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join("/");
  const body = await req.json().catch(() => ({}));

  try {
    if (path === "auth/login") {
      const key = String(body.email || "").trim().toLowerCase();
      const { data: dbUser } = await supabaseAdmin.from("users").select("*").ilike("email", key).maybeSingle();
      if (dbUser && dbUser.password === body.password) {
        return NextResponse.json({ token: `dp-${dbUser.role}`, role: dbUser.role, name: dbUser.name, email: dbUser.email, executive_id: null });
      }
      const demo = DEMO_USERS[key];
      if (demo && demo.password === body.password) {
        return NextResponse.json({ token: `dp-${demo.role}`, role: demo.role, name: demo.name, email: demo.email, executive_id: null });
      }
      const { data: ex } = await supabaseAdmin.from("field_executives").select("*").ilike("email", key).maybeSingle();
      if (ex && ex.password === body.password) {
        return NextResponse.json({ token: `dp-eng-${ex.id}`, role: "engineer", name: ex.name, email: ex.email, executive_id: ex.id });
      }
      return NextResponse.json({ detail: "Invalid email or password" }, { status: 401 });
    }

    if (path === "auth/register") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim();
      const phone = String(body.phone || "").trim();
      const password = String(body.password || "");
      const zone = String(body.zone || "Anna Nagar").trim();
      if (!name || !email || password.length < 6) {
        return NextResponse.json({ detail: "Name, email, and password (6+ chars) are required" }, { status: 400 });
      }
      const { data: existing } = await supabaseAdmin.from("users").select("id").ilike("email", email).maybeSingle();
      if (existing) {
        return NextResponse.json({ detail: "An account with this email already exists" }, { status: 409 });
      }
      const { data: created, error } = await supabaseAdmin
        .from("users")
        .insert({ name, email, phone, password, role: "customer", zone })
        .select()
        .single();
      if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
      await notify(created.email, "Welcome to Dude Pro", "Your customer account is active. Book doorstep service anytime!", "info");
      return NextResponse.json({ token: "dp-customer", role: "customer", name: created.name, email: created.email, executive_id: null });
    }

    if (path === "ai/triage") {
      return NextResponse.json(runAiTriage(body.brand || "Dell", body.issue || "Screen", body.description || ""));
    }

    if (path === "bookings") {
      const triage = runAiTriage(body.brand, body.issue, body.description || "");
      const code = `FX-${rand(20600, 29999)}`;
      const visitFee = body.mode === "Doorstep" ? 199 : body.mode === "Pickup" ? 149 : 0;
      const payStatus = body.pay_now && body.payment_method !== "Pay after service" ? "Paid" : "Pending";
      const customerEmail = body.customer_email || `${String(body.customer_name || "customer").toLowerCase().replace(/\s+/g, "")}@gmail.com`;

      const { data: avail } = await supabaseAdmin
        .from("field_executives")
        .select("*")
        .neq("status", "offline")
        .order("rating", { ascending: false })
        .limit(1);
      const best = avail?.[0] || null;

      await supabaseAdmin.from("bookings").insert({
        code,
        customer_name: body.customer_name,
        customer_phone: body.customer_phone,
        customer_email: customerEmail,
        address: body.address || "",
        brand: body.brand,
        issue: body.issue,
        description: body.description || "",
        mode: body.mode || "Doorstep",
        slot: body.slot || "Today 12-2 PM",
        visit_fee: visitFee,
        estimated_cost: triage.total_with_gst,
        payment_status: payStatus,
        payment_method: body.payment_method || "UPI",
        status: best ? "Assigned" : "Unassigned",
        executive_id: best ? best.id : null,
      });

      let ticketRaised: string | null = null;
      if (triage.auto_raise_ticket) {
        await supabaseAdmin.from("tickets").insert({
          code,
          booking_code: code,
          title: `${body.brand} – ${body.issue}`,
          customer_name: body.customer_name,
          executive_name: best ? best.name : null,
          column: "open",
          priority: triage.severity,
          sla_text: `${triage.estimated_hours}h SLA`,
          sla_pct: 15,
          ai_diagnosis: triage.ai_notes,
        });
        ticketRaised = code;
      }

      if (payStatus === "Paid" && visitFee > 0) {
        await supabaseAdmin.from("payments").insert({
          txn_id: `TXN${rand(10000, 99999)}`,
          ticket_code: code,
          customer_name: body.customer_name,
          method: body.payment_method || "UPI",
          amount: visitFee,
          status: "Paid",
          payment_link: `https://pay.dudepro.in/${code}`,
        });
      }

      await notify(
        customerEmail,
        `Booking ${code} Confirmed`,
        best ? `${best.name} (${best.skill_level}) has been dispatched for ${body.brand} ${body.issue}.` : `Booking ${code} received and queued for dispatch.`,
        "info"
      );
      if (best?.email) {
        await notify(best.email, `New Job ${code}`, `${body.brand} ${body.issue} for ${body.customer_name} (${body.slot}).`, "info");
      }

      return NextResponse.json({ code, status: best ? "Assigned" : "Unassigned", assigned_executive: best?.name || null, ticket_raised: ticketRaised, triage });
    }

    if (path === "bookings/auto-assign") {
      const [{ data: un }, { data: pool }] = await Promise.all([
        supabaseAdmin.from("bookings").select("*").eq("status", "Unassigned"),
        supabaseAdmin.from("field_executives").select("*").neq("status", "offline"),
      ]);
      let count = 0;
      if (pool && pool.length > 0) {
        for (const b of un || []) {
          const ex = pool[count % pool.length];
          await supabaseAdmin.from("bookings").update({ executive_id: ex.id, status: "Assigned" }).eq("id", b.id);
          await notify(b.customer_email, `Engineer Assigned (${b.code})`, `${ex.name} is assigned to your ${b.brand} repair.`, "info");
          count++;
        }
      }
      return NextResponse.json({ assigned_count: count });
    }

    if (slug[0] === "bookings" && slug[2] === "assign" && slug[3]) {
      const code = slug[1];
      const execId = Number(slug[3]);
      const [{ data: ex }, { data: bk }] = await Promise.all([
        supabaseAdmin.from("field_executives").select("*").eq("id", execId).single(),
        supabaseAdmin.from("bookings").select("customer_email,brand").eq("code", code).maybeSingle(),
      ]);
      await supabaseAdmin.from("bookings").update({ executive_id: execId, status: "Assigned" }).eq("code", code);
      if (ex) {
        await supabaseAdmin.from("tickets").update({ executive_name: ex.name }).eq("code", code);
        await notify(bk?.customer_email, `Engineer Assigned (${code})`, `${ex.name} is assigned to your ${bk?.brand || "laptop"} repair.`, "info");
      }
      return NextResponse.json({ code, executive: ex?.name, status: "Assigned" });
    }

    if (slug[0] === "bookings" && slug[2] === "status") {
      const code = slug[1];
      const patch: Record<string, unknown> = { status: body.status };
      if (body.diagnosis) patch.diagnosis_notes = body.diagnosis;
      if (body.quote_amount !== undefined) patch.estimated_cost = body.quote_amount;
      if (body.status === "Completed") patch.payment_status = "Paid";
      const { data: updated } = await supabaseAdmin.from("bookings").update(patch).eq("code", code).select().maybeSingle();
      if (updated?.customer_email) {
        await notify(
          updated.customer_email,
          `Status Update: ${code}`,
          body.diagnosis ? `Status is now ${body.status}. Diagnosis: ${body.diagnosis}` : `Your repair status updated to ${body.status}.`,
          body.status === "Completed" ? "success" : "info"
        );
      }
      return NextResponse.json({ code, status: body.status, estimated_cost: body.quote_amount || 0 });
    }

    if (slug[0] === "bookings" && slug[2] === "approve-quote") {
      const code = slug[1];
      const { data: b } = await supabaseAdmin.from("bookings").select("*").eq("code", code).single();
      if (!b) return NextResponse.json({ detail: "Not found" }, { status: 404 });
      await supabaseAdmin.from("bookings").update({ quote_approved: true, payment_status: "Paid" }).eq("code", code);
      await supabaseAdmin.from("payments").insert({
        txn_id: `TXN${rand(10000, 99999)}`,
        ticket_code: code,
        customer_name: b.customer_name,
        method: "UPI",
        amount: b.estimated_cost,
        status: "Paid",
        payment_link: `https://pay.dudepro.in/${code}`,
      });
      await notify(b.customer_email, `Quote Approved (${code})`, `Payment of ₹${b.estimated_cost} recorded. Repair proceeding.`, "success");
      return NextResponse.json({ code, quote_approved: true, payment_status: "Paid" });
    }

    if (path === "tickets") {
      const code = `FX-${rand(30000, 39999)}`;
      const { data, error } = await supabaseAdmin
        .from("tickets")
        .insert({
          code,
          title: body.title,
          customer_name: body.customer_name,
          column: "open",
          priority: body.priority || "Normal",
          sla_text: "4h SLA",
          sla_pct: 15,
          ai_diagnosis: body.description || "Customer support query",
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data);
    }

    if (path === "executives") {
      const { data, error } = await supabaseAdmin
        .from("field_executives")
        .insert({
          name: body.name,
          email: String(body.email || "").trim(),
          password: body.password || "Engineer123@",
          zone: body.zone || "Anna Nagar",
          skill_level: body.skill_level || "L2 Hardware",
          work_type: body.work_type || "Part-time",
          status: "available",
        })
        .select()
        .single();
      if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
      return NextResponse.json(data);
    }

    if (slug[0] === "executives" && slug[2] === "pick" && slug[3]) {
      const execId = Number(slug[1]);
      const code = slug[3];
      const { data: ex } = await supabaseAdmin.from("field_executives").select("*").eq("id", execId).single();
      if (!ex || ex.status === "offline") return NextResponse.json({ detail: "Go Online first" }, { status: 400 });
      await supabaseAdmin.from("bookings").update({ executive_id: execId, status: "Assigned" }).eq("code", code);
      await supabaseAdmin.from("field_executives").update({ status: "travel", jobs_today: (ex.jobs_today || 0) + 1 }).eq("id", execId);
      return NextResponse.json({ code, executive: ex.name, status: "Assigned" });
    }

    if (path === "devices") {
      const { data, error } = await supabaseAdmin
        .from("devices")
        .insert({
          owner_email: String(body.owner_email || "").trim(),
          name: body.name,
          serial_number: body.serial_number,
          warranty_status: body.warranty_status || "Pay-per-Visit",
        })
        .select()
        .single();
      if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
      return NextResponse.json(data);
    }

    if (slug[0] === "chat" && slug[1]) {
      const ticketCode = slug[1];
      const { data: msg } = await supabaseAdmin
        .from("chat_messages")
        .insert({
          ticket_code: ticketCode,
          sender: body.sender || "customer",
          sender_name: body.sender_name || "User",
          content: body.content,
        })
        .select()
        .single();

      let aiReply = null;
      if (body.ask_ai) {
        const { data: tk } = await supabaseAdmin.from("tickets").select("*").eq("code", ticketCode).maybeSingle();
        const res = runAiChatReply(body.content, tk);
        if (res.escalate && tk) {
          await supabaseAdmin.from("tickets").update({ column: "escalated", priority: "Critical" }).eq("code", ticketCode);
        }
        const { data: aiRow } = await supabaseAdmin
          .from("chat_messages")
          .insert({
            ticket_code: ticketCode,
            sender: "ai",
            sender_name: "DudeBot AI",
            content: res.reply,
          })
          .select()
          .single();
        aiReply = aiRow;
      }
      return NextResponse.json({ message: msg, ai_reply: aiReply });
    }

    if (path === "payments/link") {
      const { data, error } = await supabaseAdmin
        .from("payments")
        .insert({
          txn_id: `TXN${rand(10000, 99999)}`,
          ticket_code: body.ticket_code,
          customer_name: body.customer_name,
          method: body.method || "UPI",
          amount: body.amount,
          status: "Pending",
          payment_link: `https://pay.dudepro.in/${body.ticket_code}`,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
      return NextResponse.json(data);
    }

    if (slug[0] === "payments" && slug[2] === "pay") {
      const txnId = slug[1];
      const { data, error } = await supabaseAdmin.from("payments").update({ status: "Paid" }).eq("txn_id", txnId).select().single();
      if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
      return NextResponse.json(data);
    }

    if (path === "reviews") {
      const bookingCode = String(body.booking_code || "").trim();
      const rating = Math.max(1, Math.min(5, Number(body.rating || 5)));
      const { data: bk } = await supabaseAdmin.from("bookings").select("executive_id,customer_name").eq("code", bookingCode).maybeSingle();
      const execId = bk?.executive_id || null;
      const { data, error } = await supabaseAdmin
        .from("service_reviews")
        .upsert(
          {
            booking_code: bookingCode,
            customer_name: body.customer_name || bk?.customer_name || "Customer",
            executive_id: execId,
            rating,
            comment: String(body.comment || "").trim(),
          },
          { onConflict: "booking_code" }
        )
        .select()
        .single();
      if (error) return NextResponse.json({ detail: error.message }, { status: 400 });

      if (execId) {
        const { data: allReviews } = await supabaseAdmin.from("service_reviews").select("rating").eq("executive_id", execId);
        if (allReviews && allReviews.length > 0) {
          const avg = Number((allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(2));
          await supabaseAdmin.from("field_executives").update({ rating: avg }).eq("id", execId);
        }
      }
      return NextResponse.json(data);
    }

    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ detail: err instanceof Error ? err.message : "Server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = slug.join("/");
  const body = await req.json().catch(() => ({}));

  if (slug[0] === "tickets" && slug[1]) {
    const patch: Record<string, unknown> = {};
    if (body.column) {
      patch.column = body.column;
      if (body.column === "resolved") {
        patch.sla_text = "Met";
        patch.sla_pct = 100;
      }
      if (body.column === "escalated") {
        patch.priority = "Critical";
      }
    }
    if (body.priority) patch.priority = body.priority;
    const { data, error } = await supabaseAdmin.from("tickets").update(patch).eq("code", slug[1]).select().single();
    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data);
  }

  if (slug[0] === "executives" && slug[2] === "availability") {
    const { data, error } = await supabaseAdmin
      .from("field_executives")
      .update({ status: body.status })
      .eq("id", Number(slug[1]))
      .select()
      .single();
    if (error) return NextResponse.json({ detail: error.message }, { status: 400 });
    return NextResponse.json(data);
  }

  if (path === "notifications/read") {
    const email = String(body.email || "").trim();
    if (!email) return NextResponse.json({ ok: true });
    await supabaseAdmin.from("notifications").update({ is_read: true }).ilike("user_email", email);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ detail: "Not found" }, { status: 404 });
}
