import { createClient } from '@supabase/supabase-js';

// TODO: Replace with your actual Supabase project URL and anon key
const supabaseUrl = 'https://nlrjxtizmpkhglprlxim.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5scmp4dGl6bXBraGdscHJseGltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMwOTAxOTMsImV4cCI6MjA2ODY2NjE5M30.T1x9N3e0VqHIUoIqCQzb_xF1ao5YehQqztG56Uu9FqE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey); 