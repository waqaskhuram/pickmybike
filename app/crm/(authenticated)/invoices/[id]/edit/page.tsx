import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../../../lib/crm/auth";
import { saveInvoice } from "../../../../../../lib/crm/management";
import { InvoiceForm } from "../../../../../../components/crm/invoice-form";
import styles from "../../../management.module.css";

export default async function EditInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [invoiceResult, itemsResult, customersResult] = await Promise.all([
    supabase.from("invoices").select("id,customer_id,issue_date,due_date").eq("id", id).maybeSingle(),
    supabase.from("invoice_items").select("item_type,description,quantity,unit_price,discount").eq("invoice_id", id).order("created_at"),
    supabase.from("customers").select("id,name,phone").order("name"),
  ]);
  if (invoiceResult.error) throw invoiceResult.error;
  if (itemsResult.error) throw itemsResult.error;
  if (customersResult.error) throw customersResult.error;
  if (!invoiceResult.data) notFound();

  const invoice = invoiceResult.data;
  const items = (itemsResult.data ?? []).map((item) => ({
    item_type: item.item_type,
    description: item.description,
    quantity: String(item.quantity),
    unit_price: String(item.unit_price),
    discount: String(item.discount),
  }));

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>Edit billing record</p><h1>Edit invoice</h1><p>Update invoice details and itemised charges.</p></div>
      </header>
      <InvoiceForm
        customers={customersResult.data ?? []}
        action={saveInvoice}
        initialData={{
          id: invoice.id,
          customer_id: invoice.customer_id,
          issue_date: invoice.issue_date,
          due_date: invoice.due_date,
          items,
        }}
      />
    </main>
  );
}
