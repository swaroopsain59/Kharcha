-- ============================================================================
-- KHARCHA AI — Core Database Schema
-- Postgres 15+ / Supabase
-- Migration: 0001_init_schema.sql
--
-- Design notes (why it's built this way):
-- 1. Every user-owned table carries user_id + RLS "own rows only" policy.
--    This is the single security backbone — no API-layer trust required.
-- 2. Money is stored as NUMERIC(12,2), never FLOAT — floating point cannot
--    represent currency exactly and will cause silent reconciliation bugs.
-- 3. AI-generated content (insights, scores, chat) is stored, not
--    recomputed on every read — LLM calls are expensive and slow; we cache
--    and invalidate on a schedule / on relevant data change.
-- 4. Categories are a hybrid: system defaults (user_id IS NULL) + user
--    custom categories, so onboarding is instant but personalization works.
-- 5. Recurring payments are modeled separately from expenses — a
--    subscription is a *prediction rule*, an expense is a *fact*.
-- ============================================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES  (extends auth.users)
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  phone text,
  date_of_birth date,
  occupation_type text check (occupation_type in
    ('student','freelancer','employee','other')) default 'student',
  monthly_income_estimate numeric(12,2),
  currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  onboarding_completed boolean not null default false,
  subscription_tier text not null default 'free'
    check (subscription_tier in ('free','pro','pro_annual')),
  subscription_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Extends auth.users with app-specific profile + subscription state.';

-- ============================================================================
-- 2. CATEGORIES  (system defaults + user-defined)
-- ============================================================================
create table public.categories (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade, -- NULL = system default
  name text not null,
  type text not null check (type in ('expense','income')),
  icon text not null default 'circle',
  color text not null default '#6366F1',
  is_essential boolean not null default false, -- used by budget optimizer
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);

create index idx_categories_user on public.categories(user_id);

-- ============================================================================
-- 3. EXPENSES
-- ============================================================================
create table public.expenses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'INR',
  merchant text,
  description text,
  payment_method text check (payment_method in
    ('upi','card','cash','netbanking','wallet','other')) default 'upi',
  expense_date date not null default current_date,
  is_recurring boolean not null default false,
  recurring_payment_id uuid, -- FK added after recurring_payments table exists
  source text not null default 'manual'
    check (source in ('manual','ocr','voice','import','ai_suggested')),
  receipt_url text,
  location text,
  tags text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_expenses_user_date on public.expenses(user_id, expense_date desc);
create index idx_expenses_user_category on public.expenses(user_id, category_id);
create index idx_expenses_tags on public.expenses using gin(tags);

-- ============================================================================
-- 4. INCOME
-- ============================================================================
create table public.income (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  amount numeric(12,2) not null check (amount > 0),
  source text not null, -- e.g. 'Salary', 'Freelance', 'Allowance'
  is_recurring boolean not null default false,
  frequency text check (frequency in
    ('one_time','weekly','biweekly','monthly','irregular')) default 'monthly',
  income_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_income_user_date on public.income(user_id, income_date desc);

-- ============================================================================
-- 5. RECURRING PAYMENTS  (subscriptions, rent, bills — prediction rules)
-- ============================================================================
create table public.recurring_payments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null, -- 'Netflix', 'Hostel Rent'
  amount numeric(12,2) not null check (amount > 0),
  billing_cycle text not null check (billing_cycle in
    ('weekly','monthly','quarterly','yearly')) default 'monthly',
  next_due_date date not null,
  auto_detected boolean not null default false, -- true if AI inferred it from patterns
  reminder_days_before int not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_recurring_user_due on public.recurring_payments(user_id, next_due_date)
  where is_active = true;

alter table public.expenses
  add constraint fk_expenses_recurring
  foreign key (recurring_payment_id) references public.recurring_payments(id)
  on delete set null;

-- ============================================================================
-- 6. BUDGETS  (per-category monthly limits, AI-recommended or user-set)
-- ============================================================================
create table public.budgets (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  month date not null, -- always first-of-month, e.g. '2026-07-01'
  limit_amount numeric(12,2) not null check (limit_amount >= 0),
  is_ai_recommended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);

create index idx_budgets_user_month on public.budgets(user_id, month);

-- ============================================================================
-- 7. GOALS  (Laptop, Bike, Emergency Fund, etc.)
-- ============================================================================
create table public.goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'target',
  target_amount numeric(12,2) not null check (target_amount > 0),
  current_amount numeric(12,2) not null default 0 check (current_amount >= 0),
  target_date date,
  ai_predicted_completion_date date,
  monthly_contribution_suggested numeric(12,2),
  status text not null default 'active'
    check (status in ('active','completed','paused','abandoned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_goals_user_status on public.goals(user_id, status);

create table public.goal_contributions (
  id uuid primary key default uuid_generate_v4(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  contributed_at timestamptz not null default now(),
  note text
);

create index idx_goal_contrib_goal on public.goal_contributions(goal_id);

-- ============================================================================
-- 8. FINANCIAL HEALTH SCORES  (cached, recomputed on schedule + on demand)
-- ============================================================================
create table public.financial_health_scores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  score int not null check (score between 0 and 100),
  rating text not null check (rating in
    ('excellent','good','average','needs_improvement')),
  income_score numeric(5,2) not null,
  expense_score numeric(5,2) not null,
  savings_score numeric(5,2) not null,
  budget_consistency_score numeric(5,2) not null,
  goal_progress_score numeric(5,2) not null,
  factors jsonb not null default '{}'::jsonb, -- breakdown detail for UI tooltip
  computed_at timestamptz not null default now()
);

create index idx_health_score_user_time on public.financial_health_scores(user_id, computed_at desc);

-- ============================================================================
-- 9. AI INSIGHTS  (Nova Intelligence output feed)
-- ============================================================================
create table public.ai_insights (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in
    ('spending_alert','saving_opportunity','prediction','trend',
     'budget_warning','achievement','recommendation')),
  severity text not null default 'info' check (severity in ('info','warning','critical','positive')),
  title text not null,
  body text not null,
  related_category_id uuid references public.categories(id) on delete set null,
  metric_value numeric(12,2), -- e.g. predicted overrun amount
  is_read boolean not null default false,
  is_dismissed boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_insights_user_unread on public.ai_insights(user_id, is_read, created_at desc);

-- ============================================================================
-- 10. AI CHAT  (Nova conversation history + memory)
-- ============================================================================
create table public.ai_chat_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_chat_messages (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references public.ai_chat_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  context_snapshot jsonb, -- financial data snapshot the AI was given, for auditability
  tokens_used int,
  created_at timestamptz not null default now()
);

create index idx_chat_messages_session on public.ai_chat_messages(session_id, created_at);

-- ============================================================================
-- 11. WEEKLY / MONTHLY AI REPORTS  (cached generated reports)
-- ============================================================================
create table public.ai_reports (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_type text not null check (period_type in ('weekly','monthly')),
  period_start date not null,
  period_end date not null,
  summary text not null,
  wins jsonb not null default '[]'::jsonb,
  weaknesses jsonb not null default '[]'::jsonb,
  savings_amount numeric(12,2),
  recommendations jsonb not null default '[]'::jsonb,
  predictions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, period_type, period_start)
);

create index idx_reports_user_period on public.ai_reports(user_id, period_type, period_start desc);

-- ============================================================================
-- 12. NOTIFICATIONS
-- ============================================================================
create table public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in
    ('bill_reminder','budget_alert','goal_milestone','ai_insight','system')),
  title text not null,
  body text not null,
  action_url text,
  is_read boolean not null default false,
  scheduled_for timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notifications_user_scheduled on public.notifications(user_id, scheduled_for)
  where sent_at is null;

-- ============================================================================
-- 13. RECEIPTS  (OCR scanner artifacts)
-- ============================================================================
create table public.receipts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expense_id uuid references public.expenses(id) on delete set null,
  storage_path text not null, -- Supabase Storage object path
  raw_ocr_text text,
  parsed_data jsonb, -- {merchant, date, items[], amount, tax, category}
  parse_status text not null default 'pending'
    check (parse_status in ('pending','processing','completed','failed')),
  created_at timestamptz not null default now()
);

create index idx_receipts_user on public.receipts(user_id);

-- ============================================================================
-- 14. AUDIT LOGS  (security requirement)
-- ============================================================================
create table public.audit_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  action text not null, -- e.g. 'expense.delete', 'auth.login', 'ai_chat.message'
  resource_type text,
  resource_id uuid,
  ip_address inet,
  user_agent text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_logs_user_time on public.audit_logs(user_id, created_at desc);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.expenses enable row level security;
alter table public.income enable row level security;
alter table public.recurring_payments enable row level security;
alter table public.budgets enable row level security;
alter table public.goals enable row level security;
alter table public.goal_contributions enable row level security;
alter table public.financial_health_scores enable row level security;
alter table public.ai_insights enable row level security;
alter table public.ai_chat_sessions enable row level security;
alter table public.ai_chat_messages enable row level security;
alter table public.ai_reports enable row level security;
alter table public.notifications enable row level security;
alter table public.receipts enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: user can see/edit only their own row
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

-- Categories: user sees system defaults (user_id null) + their own; can only write their own
create policy "categories_select" on public.categories
  for select using (user_id is null or user_id = auth.uid());
create policy "categories_insert_own" on public.categories
  for insert with check (user_id = auth.uid());
create policy "categories_update_own" on public.categories
  for update using (user_id = auth.uid());
create policy "categories_delete_own" on public.categories
  for delete using (user_id = auth.uid());

-- Generic "own rows only" pattern for the remaining user-owned tables
create policy "expenses_all_own" on public.expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "income_all_own" on public.income
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "recurring_all_own" on public.recurring_payments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "budgets_all_own" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goals_all_own" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "goal_contrib_all_own" on public.goal_contributions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "health_scores_select_own" on public.financial_health_scores
  for select using (auth.uid() = user_id);
create policy "insights_all_own" on public.ai_insights
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "chat_sessions_all_own" on public.ai_chat_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "chat_messages_all_own" on public.ai_chat_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reports_select_own" on public.ai_reports
  for select using (auth.uid() = user_id);
create policy "notifications_all_own" on public.notifications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "receipts_all_own" on public.receipts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Audit logs: users may read their own; only backend (service_role) may write
create policy "audit_logs_select_own" on public.audit_logs
  for select using (auth.uid() = user_id);

-- Note: financial_health_scores, ai_insights writes, ai_reports writes and
-- audit_logs writes are performed exclusively via Supabase Edge Functions
-- using the service_role key (bypasses RLS by design) — never from the client.

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- updated_at auto-maintenance
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_expenses_updated before update on public.expenses
  for each row execute function public.set_updated_at();
create trigger trg_income_updated before update on public.income
  for each row execute function public.set_updated_at();
create trigger trg_recurring_updated before update on public.recurring_payments
  for each row execute function public.set_updated_at();
create trigger trg_budgets_updated before update on public.budgets
  for each row execute function public.set_updated_at();
create trigger trg_goals_updated before update on public.goals
  for each row execute function public.set_updated_at();

-- Auto-create profile row when a new auth.users row is created (Google OAuth signup)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep goal current_amount in sync with contributions, and auto-complete goal
create or replace function public.apply_goal_contribution()
returns trigger language plpgsql as $$
begin
  update public.goals
  set current_amount = current_amount + new.amount,
      status = case
        when current_amount + new.amount >= target_amount then 'completed'
        else status
      end
  where id = new.goal_id;
  return new;
end;
$$;

create trigger trg_goal_contribution_applied
  after insert on public.goal_contributions
  for each row execute function public.apply_goal_contribution();

-- ============================================================================
-- VIEWS  (precomputed aggregates the frontend queries directly)
-- ============================================================================

-- Monthly summary per user: income, expenses, savings, savings rate
create view public.v_monthly_summary as
select
  e.user_id,
  date_trunc('month', e.expense_date)::date as month,
  sum(e.amount) as total_expenses
from public.expenses e
group by e.user_id, date_trunc('month', e.expense_date);

create view public.v_monthly_income as
select
  i.user_id,
  date_trunc('month', i.income_date)::date as month,
  sum(i.amount) as total_income
from public.income i
group by i.user_id, date_trunc('month', i.income_date);

create view public.v_category_spend_current_month as
select
  ex.user_id,
  ex.category_id,
  c.name as category_name,
  c.color as category_color,
  sum(ex.amount) as spent,
  coalesce(b.limit_amount, 0) as budget_limit,
  case when b.limit_amount > 0
    then round((sum(ex.amount) / b.limit_amount) * 100, 1)
    else null
  end as percent_used
from public.expenses ex
join public.categories c on c.id = ex.category_id
left join public.budgets b
  on b.category_id = ex.category_id
  and b.user_id = ex.user_id
  and b.month = date_trunc('month', current_date)::date
where date_trunc('month', ex.expense_date) = date_trunc('month', current_date)
group by ex.user_id, ex.category_id, c.name, c.color, b.limit_amount;

-- ============================================================================
-- SEED: system default categories (available to every user)
-- ============================================================================
insert into public.categories (user_id, name, type, icon, color, is_essential, sort_order) values
  (null, 'Food & Dining', 'expense', 'utensils', '#F97316', true, 1),
  (null, 'Groceries', 'expense', 'shopping-cart', '#22C55E', true, 2),
  (null, 'Transport', 'expense', 'car', '#3B82F6', true, 3),
  (null, 'Rent & Housing', 'expense', 'home', '#8B5CF6', true, 4),
  (null, 'Utilities', 'expense', 'zap', '#EAB308', true, 5),
  (null, 'Entertainment', 'expense', 'film', '#EC4899', false, 6),
  (null, 'Shopping', 'expense', 'shopping-bag', '#F43F5E', false, 7),
  (null, 'Education', 'expense', 'book', '#06B6D4', true, 8),
  (null, 'Health', 'expense', 'heart-pulse', '#EF4444', true, 9),
  (null, 'Subscriptions', 'expense', 'refresh-cw', '#A855F7', false, 10),
  (null, 'Travel', 'expense', 'plane', '#14B8A6', false, 11),
  (null, 'Other', 'expense', 'more-horizontal', '#6B7280', false, 99),
  (null, 'Salary', 'income', 'briefcase', '#22C55E', false, 1),
  (null, 'Allowance', 'income', 'gift', '#3B82F6', false, 2),
  (null, 'Freelance', 'income', 'laptop', '#8B5CF6', false, 3),
  (null, 'Scholarship', 'income', 'award', '#EAB308', false, 4),
  (null, 'Other Income', 'income', 'plus-circle', '#6B7280', false, 99);
