import Link from "next/link";
import { requireAdmin } from "../../../../lib/crm/auth";
import { saveCustomer } from "../../../../lib/crm/management";
import { ModalForm, type Field } from "../../../../components/crm/modal-form";
import styles from "../management.module.css";

const fields: Field[] = [
  { name: "name", label: "Customer name", required: true },
  { name: "phone", label: "Phone", type: "tel", required: true },
  { name: "alternate_phone", label: "Alternate phone", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "city", label: "City" },
  { name: "address", label: "Address", type: "textarea" },
  { name: "notes", label: "Notes", type: "textarea" },
];

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { q = "" } = await searchParams;
  let query = supabase
    .from("customers")
    .select("id,name,phone,alternate_phone,email,address,city,notes,created_at")
    .order("created_at", { ascending: false });

  if (q) {
    query = query.or(
      `name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%`,
    );
  }

  const { data, error } = await query;
  if (error) throw error;
  const customers = data ?? [];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>Customer records</p>
          <h1>Customers</h1>
          <p>Manage customer contacts, addresses and workshop history.</p>
        </div>
        <ModalForm triggerLabel="+ Add customer" title="Add customer" fields={fields} action={saveCustomer} />
      </header>

      <form className={styles.toolbar}>
        <input name="q" defaultValue={q} placeholder="Search name, phone or email..." />
        <button type="submit">Search</button>
      </form>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr><th>Customer</th><th>Phone</th><th>Location</th><th>Added</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td><strong>{customer.name}</strong><small>{customer.email || "No email"}</small></td>
                <td>{customer.phone}<small>{customer.alternate_phone ? ` / ${customer.alternate_phone}` : ""}</small></td>
                <td>{customer.city || customer.address || "—"}</td>
                <td>{new Date(customer.created_at).toLocaleDateString("en-PK")}</td>
                <td>
                  <span className={styles.edit}>
                    <ModalForm triggerLabel="Edit" title={`Edit ${customer.name}`} fields={fields} action={saveCustomer} initialValues={customer} />
                  </span>
                  {" "}
                  <Link href={`/crm/customers/${customer.id}`}>View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {customers.length === 0 ? <p className={styles.empty}>No customers found.</p> : null}
      </div>
    </main>
  );
}
