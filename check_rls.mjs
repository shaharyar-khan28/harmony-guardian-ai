import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkPolicies() {
  console.log("Checking RLS...");
  const { data, error } = await supabase.rpc('get_policies');
  if (error) {
    console.error("Cannot use RPC:", error.message);
  } else {
    console.log("Policies:", data);
  }
}

checkPolicies();
