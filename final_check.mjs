import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";

const supabase = createClient(supabaseUrl, supabaseKey);

async function finalDiagnostic() {
  console.log("🚀 FINAL DIAGNOSTIC START");

  // 1. Check if we can even reach the table
  const { data: grievances, error: gError } = await supabase
    .from('grievances')
    .select('complaint_id, evidence_urls')
    .order('created_at', { ascending: false })
    .limit(5);

  if (gError) {
    console.error("❌ DB ERROR:", gError.message);
  } else {
    console.log("✅ Last 5 reports in DB:");
    grievances.forEach(g => {
      console.log(`- ID: ${g.complaint_id} | Evidence URLs: ${JSON.stringify(g.evidence_urls)}`);
    });
  }

  // 2. Try a "Probe Upload" to see if bucket exists
  console.log("🔍 Probing 'evidence' bucket...");
  const testFile = new Blob(['test content'], { type: 'text/plain' });
  const { data: uploadData, error: uError } = await supabase.storage
    .from('evidence')
    .upload('test-probe.txt', testFile, { upsert: true });

  if (uError) {
    console.error("❌ UPLOAD PROBE FAILED:", uError.message);
    if (uError.message.includes("bucket_id = 'evidence'")) {
        console.log("🛑 CONFIRMED: The bucket 'evidence' DOES NOT EXIST or is not accessible.");
    }
  } else {
    console.log("✅ UPLOAD PROBE SUCCESS! Bucket exists and is writable.");
  }
}

finalDiagnostic();
