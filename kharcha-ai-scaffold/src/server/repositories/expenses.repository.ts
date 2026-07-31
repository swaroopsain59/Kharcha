import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

type Expense = Database["public"]["Tables"]["expenses"]["Row"];
type ExpenseInsert = Database["public"]["Tables"]["expenses"]["Insert"];

/**
 * Repository pattern rationale:
 * Route Handlers and Server Actions never call `supabase.from(...)` directly.
 * Every table gets a repository like this one. Reasons:
 *   1. Query shape (joins, ordering, pagination) is defined once, not
 *      re-derived at every call site — so the "recent transactions" list
 *      on Dashboard and Reports can't silently drift apart.
 *   2. Repositories are the seam for unit tests — mock the repository,
 *      not the Supabase client internals.
 *   3. If we ever swap the ORM or add a caching layer, only this file
 *      changes; every screen and AI service stays untouched.
 *
 * Services (src/server/services/*) call repositories and add business
 * logic (e.g. "recompute health score after this write"). Repositories
 * never contain business logic — only data shape and access.
 */
export class ExpensesRepository {
  constructor(private readonly db: SupabaseClient<Database>) {}

  async listForUser(
    userId: string,
    opts: { from?: string; to?: string; categoryId?: string; limit?: number } = {}
  ): Promise<Expense[]> {
    let query = this.db
      .from("expenses")
      .select("*")
      .eq("user_id", userId)
      .order("expense_date", { ascending: false })
      .limit(opts.limit ?? 50);

    if (opts.from) query = query.gte("expense_date", opts.from);
    if (opts.to) query = query.lte("expense_date", opts.to);
    if (opts.categoryId) query = query.eq("category_id", opts.categoryId);

    const { data, error } = await query;
    if (error) throw new RepositoryError("expenses.listForUser", error.message);
    return data ?? [];
  }

  async create(expense: ExpenseInsert): Promise<Expense> {
    const { data, error } = await this.db
      .from("expenses")
      .insert(expense)
      .select()
      .single();

    if (error) throw new RepositoryError("expenses.create", error.message);
    return data;
  }

  async currentMonthTotal(userId: string): Promise<number> {
    const firstOfMonth = new Date();
    firstOfMonth.setDate(1);
    const { data, error } = await this.db
      .from("expenses")
      .select("amount")
      .eq("user_id", userId)
      .gte("expense_date", firstOfMonth.toISOString().slice(0, 10));

    if (error) throw new RepositoryError("expenses.currentMonthTotal", error.message);
    return (data ?? []).reduce((sum, row) => sum + Number(row.amount), 0);
  }
}

export class RepositoryError extends Error {
  constructor(
    public readonly operation: string,
    message: string
  ) {
    super(`[${operation}] ${message}`);
    this.name = "RepositoryError";
  }
}
