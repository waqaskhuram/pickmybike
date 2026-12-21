import type { SupabaseClient } from "@supabase/supabase-js";

export type ReportData = {
  from: string;
  to: string;
  invoiceTotal: number;
  collected: number;
  outstanding: number;
  cashCollected: number;
  bankCollected: number;
  activeJobs: number;
  completedJobs: number;
  invoices: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  jobs: Array<Record<string, unknown>>;
};

export async function getReportData(
  supabase: SupabaseClient,
  from: string,
  to: string,
): Promise<ReportData> {
  const start = `${from}T00:00:00Z`;
  const end = `${to}T23:59:59Z`;
  const [invoiceResult, paymentResult, jobResult] = await Promise.all([
    supabase
      .from("invoices")
      .select("id,invoice_number,issue_date,grand_total,paid_amount,outstanding_balance,payment_status,customers(name)")
      .gte("issue_date", from)
      .lte("issue_date", to)
      .order("issue_date", { ascending: false }),
    supabase
      .from("payments")
      .select("id,amount,payment_method,payment_date,transaction_reference,invoices(invoice_number)")
      .gte("payment_date", from)
      .lte("payment_date", to)
      .order("payment_date", { ascending: false }),
    supabase
      .from("job_cards")
      .select("id,job_number,status,created_at")
      .gte("created_at", start)
      .lte("created_at", end)
      .order("created_at", { ascending: false }),
  ]);

  if (invoiceResult.error) throw invoiceResult.error;
  if (paymentResult.error) throw paymentResult.error;
  if (jobResult.error) throw jobResult.error;

  const invoices = (invoiceResult.data ?? []) as Array<Record<string, unknown>>;
  const payments = (paymentResult.data ?? []) as Array<Record<string, unknown>>;
  const jobs = (jobResult.data ?? []) as Array<Record<string, unknown>>;

  return {
    from,
    to,
    invoiceTotal: sum(invoices, "grand_total"),
    collected: sum(invoices, "paid_amount"),
    outstanding: sum(invoices, "outstanding_balance"),
    cashCollected: sumByMethod(payments, "cash"),
    bankCollected: sumByMethod(payments, "bank_transfer"),
    activeJobs: jobs.filter(
      (job) => job.status !== "completed" && job.status !== "cancelled",
    ).length,
    completedJobs: jobs.filter((job) => job.status === "completed").length,
    invoices,
    payments,
    jobs,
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
