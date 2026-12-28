import { requireAdmin } from "../../../../../lib/crm/auth";
import { saveInvoice } from "../../../../../lib/crm/management";
import { InvoiceForm } from "../../../../../components/crm/invoice-form";
import styles from "../../management.module.css";

export default async function NewInvoicePage() {
  const { supabase } = await requireAdmin();
  const customersResult = await supabase.from("customers").select("id,name,phone").order("name");
  if (customersResult.error) throw customersResult.error;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>Create billing record</p><h1>New invoice</h1><p>Build an itemised PKR invoice for a customer.</p></div>
      </header>
      <InvoiceForm
        customers={customersResult.data ?? []}
        action={saveInvoice}
      />
    </main>
  );
}
