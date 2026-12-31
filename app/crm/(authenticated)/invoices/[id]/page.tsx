import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../../lib/crm/auth";
import { deleteInvoice } from "../../../../../lib/crm/management";
import { PrintButton } from "../../../../../components/crm/print-button";
import { InvoiceActions } from "../../../../../components/crm/invoice-actions";
import styles from "./invoice.module.css";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [invoiceResult, itemsResult, settingsResult] = await Promise.all([
    supabase
      .from("invoices")
      .select(
        "*,customers(name,phone,address,city,motorcycles(make,model,registration_number,engine_number,chassis_number))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("invoice_items").select("*").eq("invoice_id", id).order("created_at"),
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  if (invoiceResult.error) throw invoiceResult.error;
  if (itemsResult.error) throw itemsResult.error;
  if (settingsResult.error) throw settingsResult.error;
  if (!invoiceResult.data) notFound();

  const invoice = invoiceResult.data;
  const items = itemsResult.data ?? [];
  const settings = settingsResult.data;
  const customer = Array.isArray(invoice.customers)
    ? invoice.customers[0]
    : invoice.customers;
  const motorcycles = Array.isArray(customer?.motorcycles)
    ? customer.motorcycles
    : customer?.motorcycles
      ? [customer.motorcycles]
      : [];

  return (
    <main className={styles.page}>
      <div className={styles.toolbar}>
        <span>Invoice preview</span>
        <div className={styles.toolbarActions}>
          <InvoiceActions id={invoice.id} deleteAction={deleteInvoice} />
          <PrintButton />
        </div>
      </div>
      <article className={styles.invoice} data-invoice-print>
        <header>
          <div>
            {settings?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className={styles.logo} src={settings.logo_url} alt="" />
            ) : null}
            <p>{settings?.business_name || "Pick My Bike"}</p>
            <h1>INVOICE</h1>
          </div>
          <div><strong>{invoice.invoice_number}</strong><span>Issue: {invoice.issue_date}</span><span>Due: {invoice.due_date || "—"}</span></div>
        </header>
        <section className={styles.party}>
          <div><small>Billed to</small><strong>{customer?.name}</strong><span>{customer?.phone}</span><span>{customer?.address || ""}</span></div>
          <div><small>Status</small><strong>{invoice.payment_status.replace("_", " ")}</strong><span>Currency: PKR</span></div>
          <div>
            <small>Bike details</small>
            {motorcycles.length > 0 ? motorcycles.map((bike, index) => (
              <div className={styles.bike} key={`${bike.registration_number}-${index}`}>
                <strong>{bike.make} {bike.model}</strong>
                <span>Registration: {bike.registration_number}</span>
                {bike.engine_number ? <span>Engine: {bike.engine_number}</span> : null}
                {bike.chassis_number ? <span>Chassis: {bike.chassis_number}</span> : null}
              </div>
            )) : <span>—</span>}
          </div>
        </section>
        <table>
          <thead><tr><th>Item</th><th>Description</th><th>Qty</th><th>Unit</th><th>Discount</th><th>Total</th></tr></thead>
          <tbody>{items.map((item) => (
            <tr key={item.id}>
              <td>{capitalize(item.item_type)}</td><td>{item.description}</td><td>{item.quantity}</td>
              <td>{money(item.unit_price)}</td><td>{money(item.discount)}</td>
              <td>{money(item.line_total)}</td>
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
        <footer className={styles.footer}>
          {settings?.invoice_footer || "Thank you for choosing Pick My Bike."}
        </footer>
      </article>
    </main>
  );
}

function money(value: number) {
  return `PKR ${Number(value).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
