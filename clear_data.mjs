import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function clearData() {
  console.log("Deleting all complaints (grievances)...");
  const { data, error } = await supabase.from('grievances').delete().neq('id', '00000000-0000-0000-0000-000000000000').select();
  
  if (error) {
    console.error("Error deleting grievances:", error);
  } else {
    console.log("Complaints deleted successfully. Count:", data?.length || 0);
  }
}

clearData();
