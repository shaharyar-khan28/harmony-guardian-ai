import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Manually parse .env to avoid needing the dotenv package
const envPath = path.join(__dirname, '.env');
let parsedEnv = {};
if (fs.existsSync(envPath)) {
  const envFile = fs.readFileSync(envPath, 'utf8');
  envFile.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      let key = match[1];
      let value = match[2] || '';
      value = value.replace(/^['"]|['"]$/g, '');
      parsedEnv[key] = value;
    }
  });
}

const SUPABASE_URL = parsedEnv['VITE_SUPABASE_URL'] || process.env.VITE_SUPABASE_URL || "https://cwyoxdyrujacezlzcmxl.supabase.co";
const SUPABASE_SERVICE_KEY = parsedEnv['SUPABASE_SERVICE_ROLE_KEY'] || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_KEY) {
  console.error("❌ ERROR: SUPABASE_SERVICE_ROLE_KEY is missing in your .env file!");
  console.error("Please add it to your .env file and run this script again.");
  process.exit(1);
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function deleteAllUsers() {
  console.log("Fetching all users from the backend...");
  const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
  
  if (listError) {
    console.error("Error fetching users:", listError);
    return;
  }

  if (users.length === 0) {
    console.log("✅ The database is already empty. No users found.");
    return;
  }

  console.log(`Found ${users.length} users. Deleting them now...`);

  for (const user of users) {
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      console.error(`Failed to delete user ${user.email}:`, deleteError);
    } else {
      console.log(`Deleted user: ${user.email}`);
    }
  }

  console.log("🎉 All users have been successfully wiped from the backend!");
}

deleteAllUsers();
