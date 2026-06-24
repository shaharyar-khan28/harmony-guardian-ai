
-- Add sent_to column to grievances for complaint routing
ALTER TABLE public.grievances ADD COLUMN sent_to text NOT NULL DEFAULT 'all';
-- Valid values: 'faculty', 'head', 'all'
