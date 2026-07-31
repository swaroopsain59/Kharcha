import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";

/**
 * Browser-side Supabase client.
 * Uses the anon key — safe to expose, since every table is protected by
 * Row Level Security (see supabase/migrations/0001_init_schema.sql).
 * Never use this client for writes to AI-generated tables
 * (financial_health_scores, ai_insights, ai_reports) — those are
 * service_role-only by RLS policy and will silently no-op here.
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
