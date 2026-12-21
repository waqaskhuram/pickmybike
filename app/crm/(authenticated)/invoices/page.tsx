import Link from "next/link";
import { requireAdmin } from "../../../../lib/crm/auth";
import styles from "../management.module.css";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { q = "" } = await searchParams;
  let query = supabase
    .from("invoices")
    .select("id,invoice_number,status,payment_status,grand_total,paid_amount,outstanding_balance,issue_date,customers(name,phone)")
    .order("created_at", { ascending: false });
  if (q) query = query.or(`invoice_number.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) throw error;
  const invoices = data ?? [];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>Billing</p><h1>Invoices</h1><p>Create itemised invoices and track balances.</p></div>
        <Link href="/crm/invoices/new" className={styles.actionLink}>+ Create invoice</Link>
      </header>
      <form className={styles.toolbar}>
        <input name="q" defaultValue={q} placeholder="Search invoice number..." />
        <button type="submit">Search</button>
      </form>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th><th>Outstanding</th><th></th></tr></thead>
          <tbody>          {invoices.map((invoice) => {
            const customer = Array.isArray(invoice.customers)
              ? invoice.customers[0]
              : invoice.customers;
            return (
            <tr key={invoice.id}>
              <td><strong>{invoice.invoice_number}</strong><small>{invoice.status}</small></td>
              <td>{customer?.name || "—"}<small>{customer?.phone || ""}</small></td>
              <td>{new Date(invoice.issue_date).toLocaleDateString("en-PK")}</td>
              <td><span className={styles.status}>{invoice.payment_status.replace("_", " ")}</span></td>
              <td>PKR {Number(invoice.grand_total).toLocaleString("en-PK")}</td>
              <td>PKR {Number(invoice.outstanding_balance).toLocaleString("en-PK")}</td>
              <td><Link href={`/crm/invoices/${invoice.id}`}>View / Print</Link></td>
            </tr>
            );
          })}</tbody>
        </table>
        {invoices.length === 0 ? <p className={styles.empty}>No invoices found.</p> : null}
      </div>
    </main>
  );
}
