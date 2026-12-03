import math
from typing import List, Optional


ISSUE_KNOWLEDGE = {
    "Screen": {"base": 2499, "hours": 3, "skill": "L2 Hardware", "parts": "LCD/eDP Display Panel", "severity": "High"},
    "Battery": {"base": 1299, "hours": 1.5, "skill": "L2 Hardware", "parts": "OEM Li-ion Battery", "severity": "Normal"},
    "Keyboard": {"base": 899, "hours": 2, "skill": "L2 Hardware", "parts": "Backlit Keyboard Module", "severity": "Normal"},
    "No Power": {"base": 3499, "hours": 24, "skill": "L3 Chip-level", "parts": "Power IC / MOSFET / Motherboard", "severity": "Critical"},
    "Slow / Virus": {"base": 599, "hours": 1.5, "skill": "L1 Software", "parts": "OS Optimization / Malware Cleanup", "severity": "Normal"},
    "Overheating": {"base": 799, "hours": 2, "skill": "L2 Hardware", "parts": "Thermal Paste & Cooling Fan Service", "severity": "Normal"},
}


def ai_triage(brand: str, issue: str, description: str = "") -> dict:
    """
    AI Triage & Instant Quote Estimator.
    Evaluates issue + free-text symptoms to predict repair duration, skill tier,
    parts, cost, and whether a long-running tracked ticket should be auto-raised.
    """
    text = f"{issue} {description}".lower()
    profile = ISSUE_KNOWLEDGE.get(issue, {"base": 1499, "hours": 3, "skill": "L2 Hardware", "parts": "Diagnostic & Service", "severity": "Normal"})

    est_cost = profile["base"]
    est_hours = profile["hours"]
    skill = profile["skill"]
    parts = profile["parts"]
    severity = profile["severity"]
    notes = []

    if any(k in text for k in ["water", "spill", "coffee", "liquid", "tea"]):
        est_cost = max(est_cost, 3999)
        est_hours = max(est_hours, 48)
        skill = "L3 Chip-level"
        severity = "Critical"
        parts = "Ultrasonic Board Cleaning + Damaged IC Replacement"
        notes.append("Liquid damage detected — requires lab ultrasonic cleaning & chip-level inspection.")

    if any(k in text for k in ["dead", "no power", "short", "spark", "smoke", "motherboard"]):
        est_cost = max(est_cost, 3499)
        est_hours = max(est_hours, 24)
        skill = "L3 Chip-level"
        severity = "Critical"
        notes.append("Likely motherboard/power-rail fault — L3 chip-level engineer recommended.")

    if "macbook" in brand.lower() or "apple" in brand.lower():
        est_cost = int(est_cost * 1.35)
        notes.append("Apple MacBook parts adjustment applied.")

    if any(k in text for k in ["flicker", "lines", "cracked", "broken display"]):
        est_cost = max(est_cost, 2899)
        notes.append("Display panel + eDP cable check included.")

    auto_raise_ticket = est_hours > 4
    if auto_raise_ticket and not notes:
        notes.append("Estimated repair > 4h — FixFlow will auto-raise a tracked ticket with SLA.")
    elif not notes:
        notes.append("Eligible for same-visit doorstep fix.")

    gst = round(est_cost * 0.18)
    return {
        "brand": brand,
        "issue": issue,
        "severity": severity,
        "required_skill": skill,
        "estimated_hours": est_hours,
        "auto_raise_ticket": auto_raise_ticket,
        "recommended_parts": parts,
        "estimated_repair_cost": est_cost,
        "gst": gst,
        "total_with_gst": est_cost + gst,
        "confidence": 0.91,
        "ai_notes": " ".join(notes),
    }


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def ai_rank_executives(executives: List, target_lat: float, target_lng: float, required_skill: str = "L2 Hardware") -> List[dict]:
    """Ranks non-offline field executives using distance, availability, skill match & rating."""
    skill_rank = {"L1 Software": 1, "L2 Hardware": 2, "L3 Chip-level": 3}
    req_level = skill_rank.get(required_skill, 2)

    ranked = []
    for ex in executives:
        if ex.status == "offline":
            continue
        dist_km = round(_haversine_km(ex.lat, ex.lng, target_lat, target_lng), 1)
        ex_level = skill_rank.get(ex.skill_level, 2)
        skill_bonus = 20 if ex_level >= req_level else -15
        avail_bonus = 25 if ex.status == "available" else (10 if ex.status == "travel" else -10)
        score = round(100 - dist_km * 4 + skill_bonus + avail_bonus + ex.rating * 5, 1)
        eta_min = max(12, int(dist_km * 4.5 + 10))
        ranked.append({
            "id": ex.id,
            "name": ex.name,
            "zone": ex.zone,
            "skill_level": ex.skill_level,
            "status": ex.status,
            "rating": ex.rating,
            "jobs_today": ex.jobs_today,
            "distance_km": dist_km,
            "eta_min": eta_min,
            "ai_score": score,
        })

    ranked.sort(key=lambda x: x["ai_score"], reverse=True)
    return ranked


def ai_chat_reply(message: str, ticket: Optional[object] = None) -> dict:
    """Context-aware FixBot AI assistant for customer queries & escalations."""
    m = message.lower()
    escalate = False

    if any(w in m for w in ["manager", "escalate", "delay", "angry", "worst", "complaint", "human", "agent"]):
        escalate = True
        reply = (
            "I've flagged this conversation for priority review and escalated it to our Service Supervisor. "
            "A human support agent will join within 10 minutes."
        )
    elif any(w in m for w in ["track", "status", "update", "where", "sla", "long"]):
        if ticket:
            reply = (
                f"Ticket #{ticket.code} ({ticket.title}) is currently '{ticket.column.upper()}' "
                f"with SLA '{ticket.sla_text}'. Assigned engineer: {ticket.executive_name or 'Being assigned'}."
            )
        else:
            reply = "Your booking is active. Our technician will update live diagnosis photos once inspection starts."
    elif any(w in m for w in ["pay", "upi", "card", "price", "cost", "invoice", "link"]):
        code = ticket.code if ticket else "FX-20481"
        reply = (
            f"You can pay via UPI (GPay/PhonePe/Paytm), Card, Net Banking, or EMI. "
            f"Payment link: pay.fixflow.in/{code}"
        )
    elif any(w in m for w in ["book", "slot", "visit", "pickup"]):
        reply = "You can book a Doorstep (₹199), Pickup & Drop (₹149), or Free Walk-in slot right from the booking card!"
    else:
        reply = "Got it! I've logged your message on the ticket. Our technician or support team will respond shortly."

    return {"reply": reply, "escalate": escalate}
