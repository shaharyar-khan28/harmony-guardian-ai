import { createClient } from '@supabase/supabase-js';

// Hardcoded for direct diagnostic
const supabaseUrl = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugEvidence() {
  console.log("🛠️  DIAGNOSTIC START");
  
  // 1. Check Table
  const { data, error } = await supabase
    .from('grievances')
    .select('id, complaint_id, title, evidence_urls')
    .order('created_at', { ascending: false })
    .limit(3);

  if (error) {
    console.error("❌ DB ERROR:", error.message);
  } else {
    console.log("✅ Last 3 grievances in database:");
    data.forEach(row => {
      console.log(`- [${row.complaint_id}] Evidence URL count: ${row.evidence_urls ? row.evidence_urls.length : 0}`);
      console.log(`  Data: ${JSON.stringify(row.evidence_urls)}`);
    });
  }

  // 2. Check Storage Buckets
  const { data: buckets, error: bError } = await supabase.storage.listBuckets();
  if (bError) {
    console.error("❌ STORAGE ERROR:", bError.message);
  } else {
    console.log("✅ Available buckets:", buckets.map(b => b.name).join(", "));
    const hasEvidence = buckets.some(b => b.name === 'evidence');
    if (!hasEvidence) console.error("🛑 CRITICAL: 'evidence' bucket is MISSING!");
  }
}

debugEvidence();
