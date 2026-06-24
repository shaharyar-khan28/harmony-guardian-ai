import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const getEnvVar = (name) => {
  const match = env.match(new RegExp(`${name}\\s*=\\s*(.*)`));
  return match ? match[1].trim().replace(/['"]/g, '') : null;
};

const supabaseUrl = getEnvVar('VITE_SUPABASE_URL');
const supabaseKey = getEnvVar('VITE_SUPABASE_PUBLISHABLE_KEY');

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase config");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
  console.log("Checking schema for project:", supabaseUrl);
  
  // Try to reach the table to see what it says
  const { data, error } = await supabase
    .from('grievances')
    .select('*')
    .limit(1);

  if (error) {
    console.log("Error querying table:", error.message);
    if (error.message.includes("column \"location\" does not exist")) {
        console.log("CONFIRMED: The 'location' column is MISSING from this database.");
    }
  } else {
    console.log("Query successful. Columns present:", Object.keys(data[0] || {}).join(", "));
  }
}

checkSchema();
