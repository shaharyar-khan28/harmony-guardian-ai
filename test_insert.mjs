import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";

const supabase = createClient(supabaseUrl, supabaseKey);

async function testInsert() {
  console.log("2. Attempting to insert grievance as anon...");
  const { data: gData, error: gErr } = await supabase.from('grievances').insert({
    complaint_id: `TEST-ANON-${Date.now()}`,
    user_id: "00000000-0000-0000-0000-000000000000",
    title: "Test Grievance Anon",
    description: "This is a test to reproduce the RLS error as anon.",
    category: "other",
    department: "computer_science",
    status: "pending",
    priority: "medium",
    is_anonymous: false,
    sent_to: "all"
  });

  if (gErr) {
    console.error("❌ DB INSERT ERROR:", gErr.message);
  } else {
    console.log("✅ DB INSERT SUCCESS!", gData);
  }
}

testInsert();
