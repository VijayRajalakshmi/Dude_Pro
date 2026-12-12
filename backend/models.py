from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from database import Base


class FieldExecutive(Base):
    __tablename__ = "field_executives"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=True)
    password = Column(String, default="Engineer123@")
    phone = Column(String, default="+91 98400 00000")
    zone = Column(String, nullable=False)
    skill_level = Column(String, nullable=False)  # L1 Software, L2 Hardware, L3 Chip-level
    work_type = Column(String, default="Part-time")  # Part-time, Full-time
    status = Column(String, default="available")  # available, busy, travel, offline
    rating = Column(Float, default=4.8)
    jobs_today = Column(Integer, default=0)
    lat = Column(Float, default=13.0827)
    lng = Column(Float, default=80.2707)


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True, nullable=False)
    customer_name = Column(String, nullable=False)
    customer_phone = Column(String, nullable=False)
    customer_email = Column(String, default="")
    address = Column(Text, default="")
    brand = Column(String, nullable=False)
    issue = Column(String, nullable=False)
    description = Column(Text, default="")
    mode = Column(String, default="Doorstep")  # Doorstep, Pickup, Walk-in
    slot = Column(String, default="Today 12-2 PM")
    visit_fee = Column(Integer, default=199)
    estimated_cost = Column(Integer, default=2499)
    diagnosis_notes = Column(Text, default="")
    quote_approved = Column(Boolean, default=False)
    payment_status = Column(String, default="Pending")  # Paid, Pending, COD, Failed
    payment_method = Column(String, default="UPI")
    status = Column(String, default="Unassigned")  # Unassigned, Assigned, In Progress, Completed
    executive_id = Column(Integer, ForeignKey("field_executives.id"), nullable=True)
    lat = Column(Float, default=13.085)
    lng = Column(Float, default=80.210)
    created_at = Column(DateTime, default=datetime.utcnow)


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    owner_email = Column(String, index=True, nullable=False)
    name = Column(String, nullable=False)
    serial_number = Column(String, nullable=False)
    warranty_status = Column(String, default="Pay-per-Visit")
    health_score = Column(String, default="90%")


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True, nullable=False)
    booking_code = Column(String, nullable=True)
    title = Column(String, nullable=False)
    customer_name = Column(String, nullable=False)
    executive_name = Column(String, nullable=True)
    column = Column(String, default="open")  # open, progress, waiting, escalated, resolved
    priority = Column(String, default="Normal")  # Normal, High, Critical
    sla_text = Column(String, default="2d 0h")
    sla_pct = Column(Integer, default=25)
    ai_diagnosis = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    ticket_code = Column(String, index=True, nullable=False)
    sender = Column(String, nullable=False)  # customer, admin, executive, ai, system
    sender_name = Column(String, default="")
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    txn_id = Column(String, unique=True, index=True, nullable=False)
    ticket_code = Column(String, nullable=False)
    customer_name = Column(String, nullable=False)
    method = Column(String, nullable=False)  # UPI, Card, NetBanking, EMI, Cash
    amount = Column(Integer, nullable=False)
    status = Column(String, default="Paid")  # Paid, Pending, Failed
    payment_link = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)
