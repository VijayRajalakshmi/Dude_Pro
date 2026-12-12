const ISSUE_KNOWLEDGE: Record<string, { base: number; hours: number; skill: string; parts: string; severity: string }> = {
  Screen: { base: 2499, hours: 3, skill: "L2 Hardware", parts: "LCD/eDP Display Panel", severity: "High" },
  Battery: { base: 1299, hours: 1.5, skill: "L2 Hardware", parts: "OEM Li-ion Battery", severity: "Normal" },
  Keyboard: { base: 899, hours: 2, skill: "L2 Hardware", parts: "Backlit Keyboard Module", severity: "Normal" },
  "No Power": { base: 3499, hours: 24, skill: "L3 Chip-level", parts: "Power IC / MOSFET / Motherboard", severity: "Critical" },
  "Slow / Virus": { base: 599, hours: 1.5, skill: "L1 Software", parts: "OS Optimization / Malware Cleanup", severity: "Normal" },
  Overheating: { base: 799, hours: 2, skill: "L2 Hardware", parts: "Thermal Paste & Cooling Fan Service", severity: "Normal" },
};

export function runAiTriage(brand: string, issue: string, description = "") {
  const text = `${issue} ${description}`.toLowerCase();
  const profile = ISSUE_KNOWLEDGE[issue] || {
    base: 1499, hours: 3, skill: "L2 Hardware", parts: "Diagnostic & Service", severity: "Normal",
  };

  let estCost = profile.base;
  let estHours = profile.hours;
  let skill = profile.skill;
  let parts = profile.parts;
  let severity = profile.severity;
  const notes: string[] = [];

  if (/water|spill|coffee|liquid|tea/.test(text)) {
    estCost = Math.max(estCost, 3999);
    estHours = Math.max(estHours, 48);
    skill = "L3 Chip-level";
    severity = "Critical";
    parts = "Ultrasonic Board Cleaning + Damaged IC Replacement";
    notes.push("Liquid damage detected — requires lab ultrasonic cleaning & chip-level inspection.");
  }
  if (/dead|no power|short|spark|smoke|motherboard/.test(text)) {
    estCost = Math.max(estCost, 3499);
    estHours = Math.max(estHours, 24);
    skill = "L3 Chip-level";
    severity = "Critical";
    notes.push("Likely motherboard/power-rail fault — L3 chip-level engineer recommended.");
  }
  if (brand.toLowerCase().includes("macbook") || brand.toLowerCase().includes("apple")) {
    estCost = Math.round(estCost * 1.35);
    notes.push("Apple MacBook parts adjustment applied.");
  }
  if (/flicker|lines|cracked|broken display/.test(text)) {
    estCost = Math.max(estCost, 2899);
    notes.push("Display panel + eDP cable check included.");
  }

  const autoRaiseTicket = estHours > 4;
  if (autoRaiseTicket && notes.length === 0) {
    notes.push("Estimated repair > 4h — Dude Pro will auto-raise a tracked ticket with SLA.");
  } else if (notes.length === 0) {
    notes.push("Eligible for same-visit doorstep fix.");
  }

  const gst = Math.round(estCost * 0.18);
  return {
    brand,
    issue,
    severity,
    required_skill: skill,
    estimated_hours: estHours,
    auto_raise_ticket: autoRaiseTicket,
    recommended_parts: parts,
    estimated_repair_cost: estCost,
    gst,
    total_with_gst: estCost + gst,
    confidence: 0.91,
    ai_notes: notes.join(" "),
  };
}

export function runAiChatReply(message: string, ticket?: { code: string; title: string; column: string; sla_text: string; executive_name?: string | null } | null) {
  const m = message.toLowerCase();
  let escalate = false;
  let reply = "Got it! I've logged your message on the ticket. Our technician or support team will respond shortly.";

  if (/manager|escalate|delay|angry|worst|complaint|human|agent/.test(m)) {
    escalate = true;
    reply = "I've flagged this conversation for priority review and escalated it to our Service Supervisor. A human support agent will join within 10 minutes.";
  } else if (/track|status|update|where|sla|long/.test(m)) {
    reply = ticket
      ? `Ticket #${ticket.code} (${ticket.title}) is currently '${ticket.column.toUpperCase()}' with SLA '${ticket.sla_text}'. Assigned engineer: ${ticket.executive_name || "Being assigned"}.`
      : "Your booking is active. Our technician will update live diagnosis once inspection starts.";
  } else if (/pay|upi|card|price|cost|invoice|link/.test(m)) {
    const code = ticket?.code || "FX-20481";
    reply = `You can pay via UPI (GPay/PhonePe/Paytm), Card, Net Banking, or EMI. Payment link: https://pay.dudepro.in/${code}`;
  } else if (/book|slot|visit|pickup/.test(m)) {
    reply = "You can book a Doorstep (₹199), Pickup & Drop (₹149), or Free Walk-in slot right from the booking studio!";
  }

  return { reply, escalate };
}
