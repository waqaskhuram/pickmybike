import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../../lib/crm/auth";
import { PrintButton } from "../../../../../components/crm/print-button";
import styles from "./invoice.module.css";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [invoiceResult, itemsResult] = await Promise.all([
    supabase.from("invoices").select("*,customers(name,phone,email,address,city)").eq("id", id).maybeSingle(),
    supabase.from("invoice_items").select("*").eq("invoice_id", id).order("created_at"),
  ]);
  if (invoiceResult.error) throw invoiceResult.error;
  if (itemsResult.error) throw itemsResult.error;
  if (!invoiceResult.data) notFound();

  const invoice = invoiceResult.data;
  const items = itemsResult.data ?? [];
  const customer = Array.isArray(invoice.customers)
    ? invoice.customers[0]
    : invoice.customers;

  return (
    <main className={styles.page}>
      <div className={styles.toolbar}>
        <span>Invoice preview</span>
        <PrintButton />
      </div>
      <article className={styles.invoice}>
        <header>
          <div><p>Pick My Bike</p><h1>INVOICE</h1></div>
          <div><strong>{invoice.invoice_number}</strong><span>Issue: {invoice.issue_date}</span><span>Due: {invoice.due_date || "—"}</span></div>
        </header>
        <section className={styles.party}>
          <div><small>Billed to</small><strong>{customer?.name}</strong><span>{customer?.phone}</span><span>{customer?.email || ""}</span><span>{customer?.address || ""}</span></div>
          <div><small>Status</small><strong>{invoice.payment_status.replace("_", " ")}</strong><span>Currency: PKR</span></div>
        </section>
        <table>
          <thead><tr><th>Item</th><th>Description</th><th>Qty</th><th>Unit</th><th>Discount</th><th>Tax</th><th>Total</th></tr></thead>
          <tbody>{items.map((item) => (
            <tr key={item.id}>
              <td>{item.item_type}</td><td>{item.description}</td><td>{item.quantity}</td>
              <td>{money(item.unit_price)}</td><td>{money(item.discount)}</td>
              <td>{money(item.tax_amount)}</td><td>{money(item.line_total)}</td>
            </tr>
          ))}</tbody>
        </table>
        <section className={styles.totals}>
          <div><span>Subtotal</span><strong>{money(invoice.subtotal)}</strong></div>
          <div><span>Discount</span><strong>{money(invoice.discount)}</strong></div>
          <div><span>Tax</span><strong>{money(invoice.tax)}</strong></div>
          <div className={styles.grand}><span>Grand total</span><strong>{money(invoice.grand_total)}</strong></div>
          <div><span>Paid</span><strong>{money(invoice.paid_amount)}</strong></div>
          <div><span>Outstanding</span><strong>{money(invoice.outstanding_balance)}</strong></div>
        </section>
      </article>
    </main>
  );
}

function money(value: number) {
  return `PKR ${Number(value).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}
