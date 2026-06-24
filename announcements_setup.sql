-- 1. Create the Announcements Table
CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    date_label TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create the Key Contacts Table
CREATE TABLE IF NOT EXISTS public.key_contacts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.key_contacts ENABLE ROW LEVEL SECURITY;

-- 4. Allow everyone to read the data
CREATE POLICY "Announcements are viewable by everyone" ON public.announcements FOR SELECT USING (true);
CREATE POLICY "Key contacts are viewable by everyone" ON public.key_contacts FOR SELECT USING (true);

-- 5. Insert initial data
INSERT INTO public.key_contacts (name, phone) VALUES 
('Campus Security', '+1 (555) 019-8822'),
('Student Counselor', '+1 (555) 012-4433'),
('Anti-Ragging Cell', '+1 (555) 011-9900');

INSERT INTO public.announcements (title, description, date_label) VALUES 
('Anti-Ragging Workshop', 'Mandatory session for all first-year students.', 'TOMORROW, 2:00 PM'),
('Scholarship Portal Open', 'State and National Merit scholarship submission forms are live. Submit documents by May 30.', 'TODAY, 10:30 AM'),
('Campus Placement Drive', 'Oracle hiring drive for CSE/IT seniors starts at 9:00 AM today at the Training & Placement Cell.', 'TODAY, 8:00 AM'),
('Mid-Term Exam Schedule', 'Final timetable for mid-semester exams is now posted on the Academic Registrar portal.', 'Yesterday'),
('Hostel Wi-Fi Upgraded', 'High-speed 1Gbps router installation completed in Block A & B corridors.', 'May 18, 2026');
