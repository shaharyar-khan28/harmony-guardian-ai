import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function checkDb() {
  console.log("Fetching all grievances...");
  const { data, error } = await supabase.from('grievances').select('*');
  if (error) {
    console.error("Error:", error);
  } else {
    console.log("Total Grievances:", data.length);
    console.log("Departments found:", Array.from(new Set(data.map(d => d.department))).join(', '));
    const hostelGrievances = data.filter(d => d.department === 'hostel');
    console.log("Hostel Grievances:", hostelGrievances.length);
    if (hostelGrievances.length > 0) {
      console.log(hostelGrievances);
    }
  }
}

checkDb();
