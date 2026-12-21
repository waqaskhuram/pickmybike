import type { SupabaseClient } from "@supabase/supabase-js";

export type DashboardMetrics = {
  totalCustomers: number;
  totalMotorcycles: number;
  activeJobCards: number;
  completedJobs: number;
  totalInvoices: number;
  revenue: number;
  outstanding: number;
  cashCollections: number;
  bankCollections: number;
};

export async function getDashboardMetrics(
  supabase: SupabaseClient,
): Promise<DashboardMetrics> {
  const [
    customers,
    motorcycles,
    activeJobs,
    completedJobs,
    invoices,
    invoiceAmounts,
    payments,
  ] = await Promise.all([
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("motorcycles")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("job_cards")
      .select("id", { count: "exact", head: true })
      .not("status", "in", "(completed,cancelled)"),
    supabase
      .from("job_cards")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed"),
    supabase
      .from("invoices")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("invoices")
      .select("paid_amount,outstanding_balance"),
    supabase
      .from("payments")
      .select("amount,payment_method"),
  ]);

  if (customers.error) throw customers.error;
  if (motorcycles.error) throw motorcycles.error;
  if (activeJobs.error) throw activeJobs.error;
  if (completedJobs.error) throw completedJobs.error;
  if (invoices.error) throw invoices.error;
  if (invoiceAmounts.error) throw invoiceAmounts.error;
  if (payments.error) throw payments.error;

  const invoiceRows = invoiceAmounts.data ?? [];
  const paymentRows = payments.data ?? [];

  return {
    totalCustomers: customers.count ?? 0,
    totalMotorcycles: motorcycles.count ?? 0,
    activeJobCards: activeJobs.count ?? 0,
    completedJobs: completedJobs.count ?? 0,
    totalInvoices: invoices.count ?? 0,
    revenue: sum(invoiceRows, "paid_amount"),
    outstanding: sum(invoiceRows, "outstanding_balance"),
    cashCollections: sumByMethod(paymentRows, "cash"),
    bankCollections: sumByMethod(paymentRows, "bank_transfer"),
  };
}

function sum(rows: Array<Record<string, unknown>>, key: string) {
  return rows.reduce((total, row) => total + Number(row[key] ?? 0), 0);
}

function sumByMethod(
  rows: Array<Record<string, unknown>>,
  method: string,
) {
  return rows.reduce(
    (total, row) =>
      row.payment_method === method
        ? total + Number(row.amount ?? 0)
        : total,
    0,
  );
}
