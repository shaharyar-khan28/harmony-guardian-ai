import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

function getEnv() {
  const envPath = path.resolve('.env');
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const lines = envContent.split('\n');
  const env = {};
  lines.forEach(line => {
    const parts = line.split('=');
    if (parts.length === 2) {
      env[parts[0].trim()] = parts[1].trim().replace(/"/g, '');
    }
  });
  return env;
}

const env = getEnv();
const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTable() {
  const { error } = await supabase.from('chat_messages').select('*').limit(1);
  if (error) {
    if (error.code === '42P01') {
      console.log("TABLE_MISSING");
    } else {
      console.log("ERROR:", error.message, error.code);
    }
  } else {
    console.log("TABLE_EXISTS");
  }
}

checkTable();
