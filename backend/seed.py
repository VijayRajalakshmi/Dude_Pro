from sqlalchemy.orm import Session
from models import FieldExecutive, Booking, Ticket, ChatMessage, Payment, Device


def seed_if_empty(db: Session):
    if db.query(FieldExecutive).count() > 0:
        return

    execs = [
        FieldExecutive(name="Arun Kumar", email="arun@gmail.com", password="Arun123@", zone="Anna Nagar", skill_level="L3 Chip-level", work_type="Part-time", status="available", rating=4.9, jobs_today=5, lat=13.0850, lng=80.2101),
        FieldExecutive(name="Divya S", email="divya@gmail.com", password="Divya123@", zone="T. Nagar", skill_level="L2 Hardware", work_type="Part-time", status="available", rating=4.8, jobs_today=3, lat=13.0418, lng=80.2341),
        FieldExecutive(name="Karthik R", email="karthik@gmail.com", password="Karthik123@", zone="Velachery", skill_level="L2 Hardware", work_type="Full-time", status="offline", rating=4.7, jobs_today=4, lat=12.9815, lng=80.2180),
        FieldExecutive(name="Mohammed F", email="mohammed@gmail.com", password="Engineer123@", zone="OMR", skill_level="L1 Software", work_type="Part-time", status="available", rating=4.6, jobs_today=2, lat=12.9166, lng=80.2290),
        FieldExecutive(name="Lakshmi P", email="lakshmi@gmail.com", password="Engineer123@", zone="Adyar", skill_level="L3 Chip-level", work_type="Full-time", status="busy", rating=4.9, jobs_today=6, lat=13.0012, lng=80.2565),
    ]
    db.add_all(execs)
    db.commit()

    bookings = [
        Booking(code="FX-20512", customer_name="Pravin", customer_phone="+91 98400 12345", customer_email="Pravin@gmail.com", address="12, 3rd Ave, Anna Nagar, Chennai", brand="Dell", issue="Screen", mode="Doorstep", slot="Today 12-2 PM", visit_fee=199, estimated_cost=3850, diagnosis_notes="Faulty eDP display IC", payment_status="Paid", payment_method="UPI", status="Assigned", executive_id=execs[0].id, lat=13.087, lng=80.212),
        Booking(code="FX-20511", customer_name="Priya Raman", customer_phone="+91 98401 55210", customer_email="Priya@gmail.com", address="45, Usman Rd, T. Nagar, Chennai", brand="Apple MacBook", issue="Battery", mode="Pickup", slot="Today 2-4 PM", visit_fee=149, estimated_cost=4500, payment_status="Pending", payment_method="Card", status="Unassigned", lat=13.040, lng=80.233),
        Booking(code="FX-20510", customer_name="Anita M", customer_phone="+91 98402 88100", customer_email="anita@gmail.com", address="88, OMR Thoraipakkam, Chennai", brand="HP", issue="No Power", mode="Doorstep", slot="Today 2-4 PM", visit_fee=199, estimated_cost=3499, payment_status="Pending", payment_method="UPI", status="Unassigned", lat=12.940, lng=80.235),
        Booking(code="FX-20509", customer_name="Pravin", customer_phone="+91 98400 12345", customer_email="Pravin@gmail.com", address="Walk-in Anna Nagar Hub", brand="Lenovo", issue="Keyboard", mode="Walk-in", slot="Today 10-12 AM", visit_fee=0, estimated_cost=899, payment_status="Paid", payment_method="UPI", status="In Progress", executive_id=execs[1].id, lat=13.085, lng=80.210),
        Booking(code="FX-20508", customer_name="Fatima Z", customer_phone="+91 98404 99887", customer_email="fatima@gmail.com", address="19, Velachery Main Rd, Chennai", brand="Asus", issue="Slow / Virus", mode="Doorstep", slot="Today 10-12 AM", visit_fee=199, estimated_cost=599, quote_approved=True, payment_status="Paid", payment_method="UPI", status="Completed", executive_id=execs[3].id, lat=12.980, lng=80.220),
    ]
    db.add_all(bookings)

    devices = [
        Device(owner_email="Pravin@gmail.com", name="Dell Inspiron 15", serial_number="DL-9942-IND", warranty_status="Dude Care+ Active (240d left)", health_score="92%"),
        Device(owner_email="Pravin@gmail.com", name="MacBook Air M2", serial_number="FVFX-8812-APP", warranty_status="Pay-per-Visit", health_score="86%"),
        Device(owner_email="Priya@gmail.com", name="MacBook Pro 14", serial_number="C02X-4410-APP", warranty_status="Dude Care+ Active (180d left)", health_score="95%"),
    ]
    db.add_all(devices)

    tickets = [
        Ticket(code="FX-20481", booking_code="FX-20512", title="Dell Inspiron – display IC replacement", customer_name="Priya Raman", executive_name="Arun Kumar", column="waiting", priority="High", sla_text="2d 4h", sla_pct=55, ai_diagnosis="Faulty display IC; spare ordered"),
        Ticket(code="FX-20477", title="MacBook Pro – liquid damage board repair", customer_name="Rahul S", executive_name="Lakshmi P", column="escalated", priority="Critical", sla_text="-3h overdue", sla_pct=100, ai_diagnosis="Ultrasonic cleaning + power rail IC"),
        Ticket(code="FX-20470", title="HP Envy – hinge & chassis swap", customer_name="Anita M", executive_name="Karthik R", column="progress", priority="Normal", sla_text="1d 2h", sla_pct=40, ai_diagnosis="Chassis mount reinforcement"),
        Ticket(code="FX-20466", title="Lenovo Legion – GPU artifacting", customer_name="Infosys AMC", executive_name="Lakshmi P", column="escalated", priority="Critical", sla_text="1h 20m", sla_pct=92, ai_diagnosis="Thermal reballing / board swap"),
        Ticket(code="FX-20458", title="Acer Swift – SSD data recovery", customer_name="Meena L", executive_name=None, column="open", priority="High", sla_text="3d", sla_pct=15, ai_diagnosis="NVMe controller read error"),
        Ticket(code="FX-20441", title="MacBook Air – keyboard replaced", customer_name="Sara K", executive_name="Mohammed F", column="resolved", priority="Normal", sla_text="Met", sla_pct=100, ai_diagnosis="Keyboard module replaced & QC passed"),
    ]
    db.add_all(tickets)

    msgs = [
        ChatMessage(ticket_code="FX-20481", sender="system", sender_name="FixFlow", content="Ticket #FX-20481 raised · Waiting for parts"),
        ChatMessage(ticket_code="FX-20481", sender="executive", sender_name="Arun Kumar", content="Hi Priya, display IC has failed. Repair estimate: ₹3,850 incl. 6-mo warranty."),
        ChatMessage(ticket_code="FX-20481", sender="customer", sender_name="Priya Raman", content="Okay, how long will it take?"),
        ChatMessage(ticket_code="FX-20481", sender="executive", sender_name="Arun Kumar", content="2–3 days. Ticket #FX-20481 is live for tracking."),
        ChatMessage(ticket_code="FX-20477", sender="system", sender_name="FixFlow", content="Ticket escalated · SLA breached by 3h"),
        ChatMessage(ticket_code="FX-20477", sender="customer", sender_name="Rahul S", content="This is getting delayed. Please connect me to a manager."),
    ]
    db.add_all(msgs)

    payments = [
        Payment(txn_id="TXN8F21", ticket_code="FX-20512", customer_name="Priya Raman", method="UPI", amount=199, status="Paid", payment_link="https://pay.fixflow.in/FX-20512"),
        Payment(txn_id="TXN8F20", ticket_code="FX-20508", customer_name="Fatima Z", method="Card", amount=1180, status="Paid", payment_link="https://pay.fixflow.in/FX-20508"),
        Payment(txn_id="TXN8F1E", ticket_code="FX-20441", customer_name="Sara K", method="UPI", amount=2950, status="Paid", payment_link="https://pay.fixflow.in/FX-20441"),
        Payment(txn_id="TXN8F1C", ticket_code="FX-20511", customer_name="Rahul S", method="NetBanking", amount=149, status="Failed", payment_link="https://pay.fixflow.in/FX-20511"),
    ]
    db.add_all(payments)
    db.commit()
