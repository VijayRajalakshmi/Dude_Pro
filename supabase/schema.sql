-- Dude Pro — Complete Supabase PostgreSQL Schema, Triggers, Indexes, Realtime & Seed Data
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cpaydklrroxwuspkhlhj/sql/new

-- 1. Users (Customers & Admins)
CREATE TABLE IF NOT EXISTS public.users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT DEFAULT '',
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  zone TEXT DEFAULT 'Anna Nagar',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Field Engineers / Technicians
CREATE TABLE IF NOT EXISTS public.field_executives (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  password TEXT DEFAULT 'Engineer123@',
  phone TEXT DEFAULT '+91 98400 00000',
  zone TEXT NOT NULL,
  skill_level TEXT NOT NULL,
  work_type TEXT DEFAULT 'Part-time',
  status TEXT DEFAULT 'available',
  rating DOUBLE PRECISION DEFAULT 4.8,
  jobs_today INTEGER DEFAULT 0,
  lat DOUBLE PRECISION DEFAULT 13.0827,
  lng DOUBLE PRECISION DEFAULT 80.2707,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Service Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id BIGSERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  address TEXT DEFAULT '',
  brand TEXT NOT NULL,
  issue TEXT NOT NULL,
  description TEXT DEFAULT '',
  mode TEXT DEFAULT 'Doorstep',
  slot TEXT DEFAULT 'Today 12-2 PM',
  visit_fee INTEGER DEFAULT 199,
  estimated_cost INTEGER DEFAULT 2499,
  diagnosis_notes TEXT DEFAULT '',
  quote_approved BOOLEAN DEFAULT FALSE,
  payment_status TEXT DEFAULT 'Pending',
  payment_method TEXT DEFAULT 'UPI',
  status TEXT DEFAULT 'Unassigned',
  executive_id BIGINT REFERENCES public.field_executives(id) ON DELETE SET NULL,
  lat DOUBLE PRECISION DEFAULT 13.085,
  lng DOUBLE PRECISION DEFAULT 80.210,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Customer Devices / Asset Locker
CREATE TABLE IF NOT EXISTS public.devices (
  id BIGSERIAL PRIMARY KEY,
  owner_email TEXT NOT NULL,
  name TEXT NOT NULL,
  serial_number TEXT NOT NULL,
  warranty_status TEXT DEFAULT 'Pay-per-Visit',
  health_score TEXT DEFAULT '90%',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. SLA Tickets
CREATE TABLE IF NOT EXISTS public.tickets (
  id BIGSERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  booking_code TEXT,
  title TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  executive_name TEXT,
  "column" TEXT DEFAULT 'open',
  priority TEXT DEFAULT 'Normal',
  sla_text TEXT DEFAULT '2d 0h',
  sla_pct INTEGER DEFAULT 25,
  ai_diagnosis TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Ticket & AI Chat Messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id BIGSERIAL PRIMARY KEY,
  ticket_code TEXT NOT NULL,
  sender TEXT NOT NULL,
  sender_name TEXT DEFAULT '',
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Payments & Invoices
CREATE TABLE IF NOT EXISTS public.payments (
  id BIGSERIAL PRIMARY KEY,
  txn_id TEXT UNIQUE NOT NULL,
  ticket_code TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  method TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT DEFAULT 'Paid',
  payment_link TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Service Reviews & Engineer Ratings
CREATE TABLE IF NOT EXISTS public.service_reviews (
  id BIGSERIAL PRIMARY KEY,
  booking_code TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  executive_id BIGINT REFERENCES public.field_executives(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Notifications (Customer, Engineer, Admin alerts)
CREATE TABLE IF NOT EXISTS public.notifications (
  id BIGSERIAL PRIMARY KEY,
  user_email TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure updated_at exists if upgrading from an earlier schema
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (lower(email));
CREATE INDEX IF NOT EXISTS idx_bookings_customer_email ON public.bookings (lower(customer_email));
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_exec_id ON public.bookings (executive_id);
CREATE INDEX IF NOT EXISTS idx_devices_owner_email ON public.devices (lower(owner_email));
CREATE INDEX IF NOT EXISTS idx_tickets_column ON public.tickets ("column");
CREATE INDEX IF NOT EXISTS idx_chat_ticket_code ON public.chat_messages (ticket_code);
CREATE INDEX IF NOT EXISTS idx_payments_ticket_code ON public.payments (ticket_code);
CREATE INDEX IF NOT EXISTS idx_notifications_user_email ON public.notifications (lower(user_email), is_read);

-- Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tickets_updated_at ON public.tickets;
CREATE TRIGGER trg_tickets_updated_at
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable Row Level Security on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_executives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Grant schema, table, and sequence privileges for Supabase API roles
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT SELECT ON public.tickets, public.chat_messages TO authenticated;
GRANT SELECT ON public.service_reviews TO anon, authenticated;

-- Idempotent RLS policies (Service role used by Next.js API routes bypasses RLS)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tickets' AND policyname='Allow authenticated read tickets') THEN
    CREATE POLICY "Allow authenticated read tickets" ON public.tickets FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='chat_messages' AND policyname='Allow authenticated read chat') THEN
    CREATE POLICY "Allow authenticated read chat" ON public.chat_messages FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='service_reviews' AND policyname='Allow public read reviews') THEN
    CREATE POLICY "Allow public read reviews" ON public.service_reviews FOR SELECT TO anon, authenticated USING (true);
  END IF;
END $$;

-- Enable Supabase Realtime on live operational tables (idempotent)
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['bookings', 'tickets', 'chat_messages', 'field_executives', 'payments', 'notifications']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- Seed Data (idempotent)
INSERT INTO public.users (name, email, phone, password, role, zone)
VALUES
  ('Pravin', 'Pravin@gmail.com', '+91 98400 12345', 'Pravin123@', 'customer', 'Anna Nagar'),
  ('Priya Raman', 'Priya@gmail.com', '+91 98401 55210', 'Priya123@', 'customer', 'T. Nagar'),
  ('System Admin', 'admin@gmail.com', '+91 98400 00001', 'Admin123@', 'admin', 'Chennai HQ')
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.field_executives (name, email, password, zone, skill_level, work_type, status, rating, jobs_today, lat, lng)
VALUES
  ('Arun Kumar', 'arun@gmail.com', 'Arun123@', 'Anna Nagar', 'L3 Chip-level', 'Part-time', 'available', 4.9, 5, 13.0850, 80.2101),
  ('Divya S', 'divya@gmail.com', 'Divya123@', 'T. Nagar', 'L2 Hardware', 'Part-time', 'available', 4.8, 3, 13.0418, 80.2341),
  ('Karthik R', 'karthik@gmail.com', 'Karthik123@', 'Velachery', 'L2 Hardware', 'Full-time', 'offline', 4.7, 4, 12.9815, 80.2180),
  ('Mohammed F', 'mohammed@gmail.com', 'Engineer123@', 'OMR', 'L1 Software', 'Part-time', 'available', 4.6, 2, 12.9166, 80.2290),
  ('Lakshmi P', 'lakshmi@gmail.com', 'Engineer123@', 'Adyar', 'L3 Chip-level', 'Full-time', 'busy', 4.9, 6, 13.0012, 80.2565)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.bookings (code, customer_name, customer_phone, customer_email, address, brand, issue, mode, slot, visit_fee, estimated_cost, diagnosis_notes, quote_approved, payment_status, payment_method, status, executive_id)
VALUES
  ('FX-20512', 'Pravin', '+91 98400 12345', 'Pravin@gmail.com', '12, 3rd Ave, Anna Nagar, Chennai', 'Dell', 'Screen', 'Doorstep', 'Today 12-2 PM', 199, 3850, 'Faulty eDP display IC', FALSE, 'Paid', 'UPI', 'Assigned', (SELECT id FROM public.field_executives WHERE email='arun@gmail.com' LIMIT 1)),
  ('FX-20511', 'Priya Raman', '+91 98401 55210', 'Priya@gmail.com', '45, Usman Rd, T. Nagar, Chennai', 'Apple MacBook', 'Battery', 'Pickup', 'Today 2-4 PM', 149, 4500, '', FALSE, 'Pending', 'Card', 'Unassigned', NULL),
  ('FX-20510', 'Anita M', '+91 98402 88100', 'anita@gmail.com', '88, OMR Thoraipakkam, Chennai', 'HP', 'No Power', 'Doorstep', 'Today 2-4 PM', 199, 3499, '', FALSE, 'Pending', 'UPI', 'Unassigned', NULL),
  ('FX-20509', 'Pravin', '+91 98400 12345', 'Pravin@gmail.com', 'Walk-in Anna Nagar Hub', 'Lenovo', 'Keyboard', 'Walk-in', 'Today 10-12 AM', 0, 899, '', FALSE, 'Paid', 'UPI', 'In Progress', (SELECT id FROM public.field_executives WHERE email='divya@gmail.com' LIMIT 1)),
  ('FX-20508', 'Fatima Z', '+91 98404 99887', 'fatima@gmail.com', '19, Velachery Main Rd, Chennai', 'Asus', 'Slow / Virus', 'Doorstep', 'Today 10-12 AM', 199, 599, '', TRUE, 'Paid', 'UPI', 'Completed', (SELECT id FROM public.field_executives WHERE email='mohammed@gmail.com' LIMIT 1))
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.devices (owner_email, name, serial_number, warranty_status, health_score)
VALUES
  ('Pravin@gmail.com', 'Dell Inspiron 15', 'DL-9942-IND', 'Dude Care+ Active (240d left)', '92%'),
  ('Pravin@gmail.com', 'MacBook Air M2', 'FVFX-8812-APP', 'Pay-per-Visit', '86%'),
  ('Priya@gmail.com', 'MacBook Pro 14', 'C02X-4410-APP', 'Dude Care+ Active (180d left)', '95%')
ON CONFLICT DO NOTHING;

INSERT INTO public.tickets (code, booking_code, title, customer_name, executive_name, "column", priority, sla_text, sla_pct, ai_diagnosis)
VALUES
  ('FX-20481', 'FX-20512', 'Dell Inspiron – display IC replacement', 'Pravin', 'Arun Kumar', 'waiting', 'High', '2d 4h', 55, 'Faulty display IC; spare ordered'),
  ('FX-20477', NULL, 'MacBook Pro – liquid damage board repair', 'Priya Raman', 'Lakshmi P', 'escalated', 'Critical', '-3h overdue', 100, 'Ultrasonic cleaning + power rail IC'),
  ('FX-20470', NULL, 'HP Envy – hinge & chassis swap', 'Anita M', 'Karthik R', 'progress', 'Normal', '1d 2h', 40, 'Chassis mount reinforcement'),
  ('FX-20441', NULL, 'MacBook Air – keyboard replaced', 'Sara K', 'Mohammed F', 'resolved', 'Normal', 'Met', 100, 'Keyboard module replaced & QC passed')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.chat_messages (ticket_code, sender, sender_name, content)
VALUES
  ('FX-20481', 'system', 'Dude Pro', 'Ticket #FX-20481 raised · Waiting for parts'),
  ('FX-20481', 'executive', 'Arun Kumar', 'Hi Pravin, display IC has failed. Repair estimate: ₹3,850 incl. 6-mo warranty.'),
  ('FX-20481', 'customer', 'Pravin', 'Okay, how long will it take?');

INSERT INTO public.payments (txn_id, ticket_code, customer_name, method, amount, status, payment_link)
VALUES
  ('TXN8F21', 'FX-20512', 'Pravin', 'UPI', 199, 'Paid', 'https://pay.dudepro.in/FX-20512'),
  ('TXN8F20', 'FX-20508', 'Fatima Z', 'Card', 1180, 'Paid', 'https://pay.dudepro.in/FX-20508'),
  ('TXN8F1E', 'FX-20441', 'Sara K', 'UPI', 2950, 'Paid', 'https://pay.dudepro.in/FX-20441'),
  ('TXN8F1C', 'FX-20511', 'Priya Raman', 'NetBanking', 149, 'Failed', 'https://pay.dudepro.in/FX-20511')
ON CONFLICT (txn_id) DO NOTHING;

INSERT INTO public.service_reviews (booking_code, customer_name, executive_id, rating, comment)
VALUES
  ('FX-20508', 'Fatima Z', (SELECT id FROM public.field_executives WHERE email='mohammed@gmail.com' LIMIT 1), 5, 'Super fast OS cleanup and thermal check at doorstep!')
ON CONFLICT (booking_code) DO NOTHING;

INSERT INTO public.notifications (user_email, title, message, type)
VALUES
  ('Pravin@gmail.com', 'Engineer Assigned', 'Arun Kumar (L3 Chip-level) is assigned to booking FX-20512.', 'info'),
  ('Pravin@gmail.com', 'Quote Ready for Approval', 'Diagnosis complete for FX-20512: Faulty eDP display IC (₹3,850).', 'warning'),
  ('arun@gmail.com', 'New Job Dispatched', 'Booking FX-20512 (Dell Screen) in Anna Nagar is assigned to you.', 'info');
