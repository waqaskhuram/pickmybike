import Link from "next/link";
import { requireAdmin } from "../../../../lib/crm/auth";
import { getReportData } from "../../../../lib/crm/reports";
import styles from "./reports.module.css";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const to = validDate(params.to) ?? new Date().toISOString().slice(0, 10);
  const from = validDate(params.from) ?? shiftDate(to, -30);
  const { supabase } = await requireAdmin();
  const report = await getReportData(supabase, from, to);
  const exportUrl = `/api/crm/reports/csv?from=${from}&to=${to}`;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p>Operational reports</p>
          <h1>Reports</h1>
          <span>Live invoice, payment and workshop activity for the selected period.</span>
        </div>
        <a href={exportUrl}>Download CSV</a>
      </header>

      <form className={styles.filters}>
        <label>From<input name="from" type="date" defaultValue={from} /></label>
        <label>To<input name="to" type="date" defaultValue={to} /></label>
        <button type="submit">Apply range</button>
      </form>

      <section className={styles.metrics}>
        <Metric label="Invoice value" value={money(report.invoiceTotal)} />
        <Metric label="Collected" value={money(report.collected)} />
        <Metric label="Outstanding" value={money(report.outstanding)} />
        <Metric label="Cash collected" value={money(report.cashCollected)} />
        <Metric label="Bank collected" value={money(report.bankCollected)} />
        <Metric label="Active jobs" value={String(report.activeJobs)} />
        <Metric label="Completed jobs" value={String(report.completedJobs)} />
        <Metric label="Payments" value={String(report.payments.length)} />
      </section>

      <section className={styles.panel}>
        <h2>Invoices in period</h2>
        <div className={styles.tableWrap}>
          <table>
            <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th><th>Outstanding</th></tr></thead>
            <tbody>{report.invoices.map((invoice) => {
              const customer = relation(invoice.customers);
              return (
                <tr key={String(invoice.id)}>
                  <td><Link href={`/crm/invoices/${String(invoice.id)}`}>{String(invoice.invoice_number)}</Link></td>
                  <td>{String(customer?.name ?? "—")}</td>
                  <td>{String(invoice.issue_date)}</td>
                  <td>{String(invoice.payment_status).replace("_", " ")}</td>
                  <td>{money(Number(invoice.grand_total))}</td>
                  <td>{money(Number(invoice.outstanding_balance))}</td>
                </tr>
              );
            })}</tbody>
          </table>
          {report.invoices.length === 0 ? <p>No invoices in this period.</p> : null}
        </div>
      </section>

      <section className={styles.panel}>
        <h2>Payments in period</h2>
        <div className={styles.tableWrap}>
          <table>
            <thead><tr><th>Invoice</th><th>Date</th><th>Method</th><th>Reference</th><th>Amount</th></tr></thead>
            <tbody>{report.payments.map((payment) => {
              const invoice = relation(payment.invoices);
              return (
                <tr key={String(payment.id)}>
                  <td>{String(invoice?.invoice_number ?? "—")}</td>
                  <td>{String(payment.payment_date)}</td>
                  <td>{String(payment.payment_method).replace("_", " ")}</td>
                  <td>{String(payment.transaction_reference ?? "—")}</td>
                  <td>{money(Number(payment.amount))}</td>
                </tr>
              );
            })}</tbody>
          </table>
          {report.payments.length === 0 ? <p>No payments in this period.</p> : null}
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article><span>{label}</span><strong>{value}</strong></article>;
}

function relation(value: unknown): Record<string, unknown> | undefined {
  if (Array.isArray(value)) return value[0] as Record<string, unknown>;
  return value as Record<string, unknown> | undefined;
}

function validDate(value?: string) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function money(value: number) {
  return `PKR ${value.toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}
