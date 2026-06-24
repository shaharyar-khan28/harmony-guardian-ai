import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const supabaseUrl = "https://cwyoxdyrujacezlzcmxl.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3eW94ZHlydWphY2V6bHpjbXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzMzE1MTEsImV4cCI6MjA4NjkwNzUxMX0.gcBMD1a4HBIvjt_C3GURhedAWeYiIRCAd1uFvo43F7k";

const supabase = createClient(supabaseUrl, supabaseKey);

async function finalVerification() {
  console.log("🚀 FINAL SYSTEM VERIFICATION");

  const filePath = 'C:/Users/khans/.gemini/antigravity/brain/8fd9a37e-7574-4fde-9e03-17745be70e5e/test_evidence_image_1775480444905.png';
  const fileBuffer = fs.readFileSync(filePath);

  // 1. Upload Test
  console.log("📤 Attempting Upload to 'evidence' bucket...");
  const { data: uploadData, error: uError } = await supabase.storage
    .from('evidence')
    .upload('verification-test.png', fileBuffer, { 
      contentType: 'image/png',
      upsert: true 
    });

  if (uError) {
    console.error("❌ UPLOAD FAILED:", uError.message);
    process.exit(1);
  }
  console.log("✅ UPLOAD SUCCESSFUL!");

  // 2. Public URL Test
  const { data: { publicUrl } } = supabase.storage
    .from('evidence')
    .getPublicUrl('verification-test.png');
  
  console.log("🔗 Generated Public URL:", publicUrl);

  // 3. Accessibility Test (Simulate Browser Fetch)
  try {
    const response = await fetch(publicUrl);
    if (response.ok) {
      console.log("🔓 PUBLIC ACCESS CONFIRMED! Status:", response.status);
    } else {
      console.error("🔒 PUBLIC ACCESS DENIED! Status:", response.status);
    }
  } catch (err) {
    console.error("❌ FETCH ERROR:", err.message);
  }
}

finalVerification();
