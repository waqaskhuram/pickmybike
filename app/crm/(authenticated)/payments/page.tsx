import { requireAdmin } from "../../../../lib/crm/auth";
import { savePayment, savePaymentAccount } from "../../../../lib/crm/management";
import { ModalForm, type Field } from "../../../../components/crm/modal-form";
import styles from "../management.module.css";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { q = "" } = await searchParams;
  const [paymentsResult, invoicesResult, accountsResult] = await Promise.all([
    supabase
      .from("payments")
      .select("*,invoices(invoice_number,customers(name)),payment_accounts(name,account_type)")
      .order("payment_date", { ascending: false }),
    supabase
      .from("invoices")
      .select("id,invoice_number,outstanding_balance,customers(name)")
      .gt("outstanding_balance", 0)
      .order("created_at", { ascending: false }),
    supabase
      .from("payment_accounts")
      .select("id,name,account_type")
      .eq("is_active", true)
      .order("name"),
  ]);
  if (paymentsResult.error) throw paymentsResult.error;
  if (invoicesResult.error) throw invoicesResult.error;
  if (accountsResult.error) throw accountsResult.error;

  const allPayments = paymentsResult.data ?? [];
  const payments = q
    ? allPayments.filter((payment) =>
        `${payment.transaction_reference ?? ""} ${payment.invoices?.invoice_number ?? ""}`
          .toLowerCase()
          .includes(q.toLowerCase()),
      )
    : allPayments;
  const invoices = invoicesResult.data ?? [];
  const accounts = accountsResult.data ?? [];

  const paymentFields: Field[] = [
    {
      name: "invoice_id",
      label: "Invoice",
      type: "select",
      required: true,
      options: invoices.map((invoice) => {
        const customer = Array.isArray(invoice.customers)
          ? invoice.customers[0]
          : invoice.customers;
        return {
          value: invoice.id,
          label: `${invoice.invoice_number} · ${customer?.name || "Customer"} · Outstanding PKR ${Number(invoice.outstanding_balance).toLocaleString("en-PK")}`,
        };
      }),
    },
    {
      name: "account_id",
      label: "Receiving account",
      type: "select",
      required: true,
      options: accounts.map((account) => ({
        value: account.id,
        label: `${account.name} · ${account.account_type}`,
      })),
    },
    {
      name: "payment_method",
      label: "Payment method",
      type: "select",
      required: true,
      options: [
        { value: "cash", label: "Cash" },
        { value: "bank_transfer", label: "Bank transfer" },
      ],
    },
    { name: "amount", label: "Amount (PKR)", type: "number", required: true, min: 0.01 },
    { name: "payment_date", label: "Payment date", type: "date", required: true, value: new Date().toISOString().slice(0, 10) },
    { name: "transaction_reference", label: "Transaction reference" },
    { name: "notes", label: "Notes", type: "textarea" },
  ];

  const accountFields: Field[] = [
    { name: "name", label: "Account name", required: true },
    {
      name: "account_type",
      label: "Account type",
      type: "select",
      required: true,
      options: [
        { value: "cash", label: "Cash" },
        { value: "bank", label: "Bank" },
      ],
    },
    { name: "bank_name", label: "Bank name" },
    { name: "account_title", label: "Account title" },
    { name: "account_number", label: "Account number" },
    { name: "iban", label: "IBAN" },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>Collections</p><h1>Payments</h1><p>Record partial or complete invoice payments.</p></div>
        <div>
          <ModalForm triggerLabel="+ Add account" title="Add receiving account" fields={accountFields} action={savePaymentAccount} />
          {" "}
          <ModalForm triggerLabel="+ Record payment" title="Record payment" fields={paymentFields} action={savePayment} />
        </div>
      </header>
      <form className={styles.toolbar}>
        <input name="q" defaultValue={q} placeholder="Search invoice or transaction reference..." />
        <button type="submit">Search</button>
      </form>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Invoice</th><th>Customer</th><th>Method</th><th>Account</th><th>Reference</th><th>Date</th><th>Amount</th></tr></thead>
          <tbody>          {payments.map((payment) => {
            const invoice = Array.isArray(payment.invoices)
              ? payment.invoices[0]
              : payment.invoices;
            const customer = Array.isArray(invoice?.customers)
              ? invoice.customers[0]
              : invoice?.customers;
            const account = Array.isArray(payment.payment_accounts)
              ? payment.payment_accounts[0]
              : payment.payment_accounts;
            return (
            <tr key={payment.id}>
              <td><strong>{invoice?.invoice_number || "—"}</strong></td>
              <td>{customer?.name || "—"}</td>
              <td>{payment.payment_method.replace("_", " ")}</td>
              <td>{account?.name || "—"}</td>
              <td>{payment.transaction_reference || "—"}</td>
              <td>{new Date(payment.payment_date).toLocaleDateString("en-PK")}</td>
              <td>PKR {Number(payment.amount).toLocaleString("en-PK")}</td>
            </tr>
            );
          })}</tbody>
        </table>
        {payments.length === 0 ? <p className={styles.empty}>No payments found.</p> : null}
      </div>
    </main>
  );
}
