// Server-side Supabase client. Uses the secret key, which bypasses row-level security.
// Never import this from browser code.

import { createClient } from "@supabase/supabase-js";
import { requireEnv } from "./config.js";

export const supabase = createClient(
  requireEnv("SUPABASE_URL"),
  requireEnv("SUPABASE_SECRET_KEY"),
  { auth: { persistSession: false } }
);
