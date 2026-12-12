import random
from typing import Dict, List, Optional
from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import Base, engine, get_db, SessionLocal
from models import FieldExecutive, Booking, Ticket, ChatMessage, Payment, Device
from seed import seed_if_empty
from ai_engine import ai_triage, ai_rank_executives, ai_chat_reply

Base.metadata.create_all(bind=engine)
with SessionLocal() as db:
    seed_if_empty(db)

app = FastAPI(title="FixFlow API & AI Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- WebSocket Manager for Live Chat ----------
class ConnectionManager:
    def __init__(self):
        self.rooms: Dict[str, List[WebSocket]] = {}

    async def connect(self, room: str, ws: WebSocket):
        await ws.accept()
        self.rooms.setdefault(room, []).append(ws)

    def disconnect(self, room: str, ws: WebSocket):
        if room in self.rooms and ws in self.rooms[room]:
            self.rooms[room].remove(ws)

    async def broadcast(self, room: str, payload: dict):
        for ws in list(self.rooms.get(room, [])):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(room, ws)


manager = ConnectionManager()


# ---------- Schemas ----------
class LoginIn(BaseModel):
    email: str
    password: str


class TriageIn(BaseModel):
    brand: str
    issue: str
    description: str = ""


class BookingIn(BaseModel):
    customer_name: str
    customer_phone: str
    customer_email: str = ""
    address: str = ""
    brand: str
    issue: str
    description: str = ""
    mode: str = "Doorstep"
    slot: str = "Today 12-2 PM"
    payment_method: str = "UPI"
    pay_now: bool = True


class TicketIn(BaseModel):
    title: str
    customer_name: str
    priority: str = "Normal"
    description: str = ""


class BookingStatusIn(BaseModel):
    status: str  # In Progress, Completed
    diagnosis: Optional[str] = None
    quote_amount: Optional[int] = None


class TicketPatch(BaseModel):
    column: Optional[str] = None
    priority: Optional[str] = None
    executive_name: Optional[str] = None


class ChatIn(BaseModel):
    sender: str = "admin"
    sender_name: str = "Sys Admin"
    content: str
    ask_ai: bool = False


class ExecutiveIn(BaseModel):
    name: str
    email: str
    password: str = "Engineer123@"
    phone: str = "+91 98400 00000"
    zone: str = "Anna Nagar"
    skill_level: str = "L2 Hardware"
    work_type: str = "Part-time"


class AvailabilityIn(BaseModel):
    status: str  # available, offline, busy, travel


class DeviceIn(BaseModel):
    owner_email: str
    name: str
    serial_number: str
    warranty_status: str = "Pay-per-Visit"


class PaymentLinkIn(BaseModel):
    ticket_code: str
    customer_name: str
    amount: int
    method: str = "UPI"


# ---------- Auth & Health & AI ----------
DEMO_USERS = {
    "pravin@gmail.com": {"password": "Pravin123@", "role": "customer", "name": "Pravin", "email": "Pravin@gmail.com"},
    "priya@gmail.com": {"password": "Priya123@", "role": "customer", "name": "Priya Raman", "email": "Priya@gmail.com"},
    "admin@gmail.com": {"password": "Admin123@", "role": "admin", "name": "System Admin", "email": "admin@gmail.com"},
}


@app.post("/api/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    key = body.email.strip().lower()
    user = DEMO_USERS.get(key)
    if user and user["password"] == body.password:
        return {
            "token": f"fixflow-{user['role']}-session",
            "role": user["role"],
            "name": user["name"],
            "email": user["email"],
            "executive_id": None,
        }
    ex = db.query(FieldExecutive).filter(FieldExecutive.email.ilike(key)).first()
    if ex and ex.password == body.password:
        return {
            "token": f"fixflow-engineer-{ex.id}",
            "role": "engineer",
            "name": ex.name,
            "email": ex.email,
            "executive_id": ex.id,
        }
    raise HTTPException(status_code=401, detail="Invalid email or password")


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "FixFlow Python AI Backend"}


@app.post("/api/ai/triage")
def run_ai_triage(body: TriageIn):
    return ai_triage(body.brand, body.issue, body.description)


# ---------- Bookings & Dispatch ----------
@app.get("/api/bookings")
def list_bookings(customer_email: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Booking)
    if customer_email:
        q = q.filter(Booking.customer_email.ilike(customer_email.strip()))
    rows = q.order_by(Booking.id.desc()).all()
    exec_map = {e.id: e.name for e in db.query(FieldExecutive).all()}
    return [
        {
            "id": b.id,
            "code": b.code,
            "customer_name": b.customer_name,
            "customer_phone": b.customer_phone,
            "customer_email": b.customer_email,
            "address": b.address,
            "brand": b.brand,
            "issue": b.issue,
            "mode": b.mode,
            "slot": b.slot,
            "visit_fee": b.visit_fee,
            "estimated_cost": b.estimated_cost,
            "diagnosis_notes": b.diagnosis_notes,
            "quote_approved": b.quote_approved,
            "payment_status": b.payment_status,
            "payment_method": b.payment_method,
            "status": b.status,
            "executive_name": exec_map.get(b.executive_id),
            "lat": b.lat,
            "lng": b.lng,
        }
        for b in rows
    ]


@app.post("/api/bookings/{code}/approve-quote")
def approve_quote(code: str, db: Session = Depends(get_db)):
    b = db.query(Booking).filter(Booking.code == code).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found")
    b.quote_approved = True
    b.payment_status = "Paid"
    db.add(Payment(
        txn_id=f"TXN{random.randint(10000, 99999)}",
        ticket_code=b.code,
        customer_name=b.customer_name,
        method="UPI",
        amount=b.estimated_cost,
        status="Paid",
        payment_link=f"https://pay.dudepro.in/{b.code}",
    ))
    db.add(ChatMessage(ticket_code=b.code, sender="system", sender_name="Dude Pro", content=f"Customer approved & paid quote ₹{b.estimated_cost} via UPI."))
    db.commit()
    return {"code": b.code, "quote_approved": True, "payment_status": b.payment_status}


# ---------- Device Vault & Analytics ----------
@app.get("/api/devices")
def list_devices(owner_email: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Device)
    if owner_email:
        q = q.filter(Device.owner_email.ilike(owner_email.strip()))
    return q.all()


@app.post("/api/devices")
def add_device(body: DeviceIn, db: Session = Depends(get_db)):
    d = Device(owner_email=body.owner_email.strip(), name=body.name, serial_number=body.serial_number, warranty_status=body.warranty_status)
    db.add(d)
    db.commit()
    db.refresh(d)
    return d


@app.get("/api/analytics")
def get_analytics(db: Session = Depends(get_db)):
    execs = db.query(FieldExecutive).all()
    bks = db.query(Booking).all()
    zones: Dict[str, dict] = {}
    for ex in execs:
        z = zones.setdefault(ex.zone, {"zone": ex.zone, "total": 0, "online": 0})
        z["total"] += 1
        if ex.status != "offline":
            z["online"] += 1
    return {
        "total_bookings": len(bks),
        "completed": sum(1 for b in bks if b.status == "Completed"),
        "unassigned": sum(1 for b in bks if b.status == "Unassigned"),
        "zones": list(zones.values()),
    }


@app.post("/api/bookings")
def create_booking(body: BookingIn, db: Session = Depends(get_db)):
    triage = ai_triage(body.brand, body.issue, body.description)
    code = f"FX-{random.randint(20600, 29999)}"
    visit_fee = 199 if body.mode == "Doorstep" else (149 if body.mode == "Pickup" else 0)
    pay_status = "Paid" if (body.pay_now and body.payment_method != "Pay after service") else "Pending"

    # Auto-assign best executive using AI ranker
    execs = db.query(FieldExecutive).all()
    ranked = ai_rank_executives(execs, 13.065, 80.225, triage["required_skill"])
    best_exec = db.query(FieldExecutive).filter(FieldExecutive.id == ranked[0]["id"]).first() if ranked else None

    booking = Booking(
        code=code,
        customer_name=body.customer_name,
        customer_phone=body.customer_phone,
        customer_email=body.customer_email,
        address=body.address,
        brand=body.brand,
        issue=body.issue,
        description=body.description,
        mode=body.mode,
        slot=body.slot,
        visit_fee=visit_fee,
        estimated_cost=triage["total_with_gst"],
        payment_status=pay_status,
        payment_method=body.payment_method,
        status="Assigned" if best_exec else "Unassigned",
        executive_id=best_exec.id if best_exec else None,
    )
    db.add(booking)

    if best_exec:
        best_exec.jobs_today += 1
        if best_exec.status == "available":
            best_exec.status = "travel"

    # Auto-raise ticket if AI predicts >4h repair
    ticket_created = None
    if triage["auto_raise_ticket"]:
        tk = Ticket(
            code=code,
            booking_code=code,
            title=f"{body.brand} – {body.issue}",
            customer_name=body.customer_name,
            executive_name=best_exec.name if best_exec else None,
            column="open",
            priority=triage["severity"],
            sla_text=f"{triage['estimated_hours']}h SLA",
            sla_pct=15,
            ai_diagnosis=triage["ai_notes"],
        )
        db.add(tk)
        ticket_created = tk.code

    if pay_status == "Paid" and visit_fee > 0:
        db.add(Payment(
            txn_id=f"TXN{random.randint(10000, 99999)}",
            ticket_code=code,
            customer_name=body.customer_name,
            method=body.payment_method,
            amount=visit_fee,
            status="Paid",
            payment_link=f"https://pay.fixflow.in/{code}",
        ))

    db.add(ChatMessage(
        ticket_code=code,
        sender="system",
        sender_name="FixFlow AI",
        content=f"Booking #{code} created. AI Triage: {triage['ai_notes']}",
    ))
    db.commit()

    return {
        "code": code,
        "status": booking.status,
        "assigned_executive": best_exec.name if best_exec else None,
        "ticket_raised": ticket_created,
        "triage": triage,
    }


@app.post("/api/bookings/{code}/assign/{exec_id}")
def assign_executive(code: str, exec_id: int, db: Session = Depends(get_db)):
    b = db.query(Booking).filter(Booking.code == code).first()
    ex = db.query(FieldExecutive).filter(FieldExecutive.id == exec_id).first()
    if not b or not ex:
        raise HTTPException(status_code=404, detail="Booking or executive not found")
    b.executive_id = ex.id
    b.status = "Assigned"
    ex.jobs_today += 1
    if ex.status == "available":
        ex.status = "travel"
    tk = db.query(Ticket).filter(Ticket.code == code).first()
    if tk:
        tk.executive_name = ex.name
    db.commit()
    return {"code": code, "executive": ex.name, "status": b.status}


@app.post("/api/bookings/auto-assign")
def auto_assign_all(db: Session = Depends(get_db)):
    unassigned = db.query(Booking).filter(Booking.status == "Unassigned").all()
    execs = db.query(FieldExecutive).all()
    count = 0
    for b in unassigned:
        ranked = ai_rank_executives(execs, b.lat, b.lng)
        if not ranked:
            continue
        ex = db.query(FieldExecutive).filter(FieldExecutive.id == ranked[0]["id"]).first()
        b.executive_id = ex.id
        b.status = "Assigned"
        ex.jobs_today += 1
        if ex.status == "available":
            ex.status = "travel"
        count += 1
    db.commit()
    return {"assigned_count": count}


@app.post("/api/bookings/{code}/status")
def update_booking_status(code: str, body: BookingStatusIn, db: Session = Depends(get_db)):
    b = db.query(Booking).filter(Booking.code == code).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found")
    b.status = body.status
    if body.diagnosis:
        b.diagnosis_notes = body.diagnosis
    if body.quote_amount is not None:
        b.estimated_cost = body.quote_amount
    if body.status == "Completed":
        b.payment_status = "Paid"
    tk = db.query(Ticket).filter(Ticket.code == code).first()
    if tk:
        if body.status == "In Progress":
            tk.column = "progress"
        elif body.status == "Completed":
            tk.column = "resolved"
            tk.sla_text = "Met"
            tk.sla_pct = 100
        if body.diagnosis:
            tk.ai_diagnosis = body.diagnosis
    db.add(ChatMessage(
        ticket_code=code,
        sender="system",
        sender_name="Dude Station",
        content=f"Job #{code} updated to {body.status}" + (f" · Quote ₹{body.quote_amount}" if body.quote_amount else ""),
    ))
    db.commit()
    return {"code": b.code, "status": b.status, "estimated_cost": b.estimated_cost}


# ---------- Tickets ----------
@app.get("/api/tickets")
def list_tickets(db: Session = Depends(get_db)):
    return db.query(Ticket).order_by(Ticket.id.desc()).all()


@app.post("/api/tickets")
def create_ticket(body: TicketIn, db: Session = Depends(get_db)):
    code = f"FX-{random.randint(30000, 39999)}"
    tk = Ticket(
        code=code,
        title=body.title,
        customer_name=body.customer_name,
        column="open",
        priority=body.priority,
        sla_text="4h SLA",
        sla_pct=15,
        ai_diagnosis=body.description or "Customer support query raised",
    )
    db.add(tk)
    db.add(ChatMessage(ticket_code=code, sender="system", sender_name="Dude Station", content=f"Support ticket #{code} raised: {body.title}"))
    db.commit()
    db.refresh(tk)
    return tk


@app.patch("/api/tickets/{code}")
def update_ticket(code: str, patch: TicketPatch, db: Session = Depends(get_db)):
    tk = db.query(Ticket).filter(Ticket.code == code).first()
    if not tk:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if patch.column:
        tk.column = patch.column
        if patch.column == "resolved":
            tk.sla_text = "Met"
            tk.sla_pct = 100
        elif patch.column == "escalated":
            tk.priority = "Critical"
    if patch.priority:
        tk.priority = patch.priority
    if patch.executive_name is not None:
        tk.executive_name = patch.executive_name
    db.commit()
    db.refresh(tk)
    return tk


# ---------- Field Executives ----------
@app.get("/api/executives")
def list_executives(db: Session = Depends(get_db)):
    return [
        {
            "id": e.id,
            "name": e.name,
            "email": e.email,
            "phone": e.phone,
            "zone": e.zone,
            "skill_level": e.skill_level,
            "work_type": e.work_type,
            "status": e.status,
            "rating": e.rating,
            "jobs_today": e.jobs_today,
            "lat": e.lat,
            "lng": e.lng,
        }
        for e in db.query(FieldExecutive).all()
    ]


@app.post("/api/executives")
def create_executive(body: ExecutiveIn, db: Session = Depends(get_db)):
    if db.query(FieldExecutive).filter(FieldExecutive.email.ilike(body.email.strip())).first():
        raise HTTPException(status_code=400, detail="Engineer email already exists")
    ex = FieldExecutive(
        name=body.name,
        email=body.email.strip(),
        password=body.password,
        phone=body.phone,
        zone=body.zone,
        skill_level=body.skill_level,
        work_type=body.work_type,
        status="available",
    )
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return {"id": ex.id, "name": ex.name, "email": ex.email, "zone": ex.zone, "skill_level": ex.skill_level, "work_type": ex.work_type, "status": ex.status}


@app.patch("/api/executives/{exec_id}/availability")
def update_availability(exec_id: int, body: AvailabilityIn, db: Session = Depends(get_db)):
    ex = db.query(FieldExecutive).filter(FieldExecutive.id == exec_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Executive not found")
    ex.status = body.status
    db.commit()
    return {"id": ex.id, "name": ex.name, "status": ex.status}


@app.post("/api/executives/{exec_id}/pick/{code}")
def engineer_pick_job(exec_id: int, code: str, db: Session = Depends(get_db)):
    ex = db.query(FieldExecutive).filter(FieldExecutive.id == exec_id).first()
    b = db.query(Booking).filter(Booking.code == code).first()
    if not ex or not b:
        raise HTTPException(status_code=404, detail="Executive or booking not found")
    if ex.status == "offline":
        raise HTTPException(status_code=400, detail="Go Online / Available first before picking a job")
    if b.status != "Unassigned":
        raise HTTPException(status_code=400, detail="Job already assigned")
    b.executive_id = ex.id
    b.status = "Assigned"
    ex.jobs_today += 1
    ex.status = "travel"
    tk = db.query(Ticket).filter(Ticket.code == code).first()
    if tk:
        tk.executive_name = ex.name
    db.commit()
    return {"code": b.code, "executive": ex.name, "status": b.status}


@app.get("/api/executives/recommend")
def recommend_executives(lat: float = 13.065, lng: float = 80.225, skill: str = "L2 Hardware", db: Session = Depends(get_db)):
    execs = db.query(FieldExecutive).all()
    return ai_rank_executives(execs, lat, lng, skill)


# ---------- Chat & WebSocket ----------
@app.get("/api/chat/{ticket_code}")
def get_chat(ticket_code: str, db: Session = Depends(get_db)):
    return db.query(ChatMessage).filter(ChatMessage.ticket_code == ticket_code).order_by(ChatMessage.id.asc()).all()


@app.post("/api/chat/{ticket_code}")
async def post_chat(ticket_code: str, body: ChatIn, db: Session = Depends(get_db)):
    msg = ChatMessage(
        ticket_code=ticket_code,
        sender=body.sender,
        sender_name=body.sender_name,
        content=body.content,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    payload = {"id": msg.id, "ticket_code": ticket_code, "sender": msg.sender, "sender_name": msg.sender_name, "content": msg.content}
    await manager.broadcast(ticket_code, payload)

    ai_msg = None
    if body.ask_ai:
        tk = db.query(Ticket).filter(Ticket.code == ticket_code).first()
        res = ai_chat_reply(body.content, tk)
        if res["escalate"] and tk:
            tk.column = "escalated"
            tk.priority = "Critical"
        ai_row = ChatMessage(ticket_code=ticket_code, sender="ai", sender_name="FixBot AI", content=res["reply"])
        db.add(ai_row)
        db.commit()
        db.refresh(ai_row)
        ai_msg = {"id": ai_row.id, "ticket_code": ticket_code, "sender": "ai", "sender_name": "FixBot AI", "content": ai_row.content}
        await manager.broadcast(ticket_code, ai_msg)

    return {"message": payload, "ai_reply": ai_msg}


@app.websocket("/ws/chat/{ticket_code}")
async def chat_ws(ws: WebSocket, ticket_code: str):
    await manager.connect(ticket_code, ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(ticket_code, ws)


# ---------- Payments ----------
@app.get("/api/payments")
def list_payments(db: Session = Depends(get_db)):
    return db.query(Payment).order_by(Payment.id.desc()).all()


@app.post("/api/payments/link")
def create_payment_link(body: PaymentLinkIn, db: Session = Depends(get_db)):
    txn_id = f"TXN{random.randint(10000, 99999)}"
    link = f"https://pay.fixflow.in/{body.ticket_code}"
    p = Payment(
        txn_id=txn_id,
        ticket_code=body.ticket_code,
        customer_name=body.customer_name,
        method=body.method,
        amount=body.amount,
        status="Pending",
        payment_link=link,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return p
