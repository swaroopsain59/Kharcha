const SUPABASE_URL = "https://udzuipdiuuvozkreujqt.supabase.co";

const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVkenVpcGRpdXV2b3prcmV1anF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk4MDAwMzcsImV4cCI6MjA5NTM3NjAzN30.pAUW2r0HWoFbOXVeACc2SDFm5BS4Zjss9ztyC0_X0Ns";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);