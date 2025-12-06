import { createClient } from '@supabase/supabase-js';

// Note: This client should ONLY be used in server-side API routes
// It has full admin privileges and bypasses RLS policies
export const getServiceSupabase = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    console.warn('Missing SUPABASE_SERVICE_ROLE_KEY. Server-side operations may fail.');
    // We might return null or throw, but for now let's try to return a client 
    // effectively forcing the user to provide the key if they want this to work.
    // If missing, downstream calls will fail naturally.
  }

  // Important: The service role key allows bypassing RLS.
  // Ensure you have set SUPABASE_SERVICE_ROLE_KEY in your .env.local file.
  // We do not use the public anon key here because we are performing admin actions on behalf of the user
  // from the server side.
  return createClient(
    supabaseUrl || '',
    supabaseServiceKey || '',
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      }
    }
  );
};

