import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function checkAudit() {
  console.log("Fetching all audit_logs...");
  const { data, error } = await supabase.from('audit_logs').select('*');
  if (error) {
    console.error("Select Error:", error);
  } else {
    console.log("Total audit_logs:", data.length);
  }
  
  console.log("Attempting insert...");
  const { error: insertError } = await supabase.from('audit_logs').insert({
    action: "Test insert from node script",
    target_type: "test"
  });
  if (insertError) {
    console.error("Insert Error:", insertError);
  } else {
    console.log("Insert successful!");
  }
}

checkAudit();
