import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://dmpdnqwaxfdxpegfnfyk.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseKey) {
  console.error("Missing VITE_SUPABASE_PUBLISHABLE_KEY. Please run with node --env-file=.env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function list() {
  const { data, error } = await supabase.from('grievances').select('id, complaint_id, category, status, created_at');
  if (error) {
    console.error("Error fetching grievances:", error);
    return;
  }
  console.log(`Total grievances: ${data.length}`);
  data.forEach(g => {
    console.log(`- ID: ${g.id} | Complaint: #${g.complaint_id} | Cat: ${g.category} | Status: ${g.status} | Created At: ${g.created_at}`);
  });
}

list();
