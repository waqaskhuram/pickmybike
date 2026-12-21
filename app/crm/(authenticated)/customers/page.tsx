import Link from "next/link";
import { requireAdmin } from "../../../../lib/crm/auth";
import { saveCustomer } from "../../../../lib/crm/management";
import { ModalForm, type Field } from "../../../../components/crm/modal-form";
import styles from "../management.module.css";

const fields: Field[] = [
  { name: "name", label: "Customer name", required: true },
  { name: "phone", label: "Phone", type: "tel", required: true },
  { name: "bike", label: "Bike (make and model)", required: true },
  { name: "registration_number", label: "Registration number", required: true },
  { name: "engine_number", label: "Engine number" },
  { name: "chassis_number", label: "Chassis number" },
  { name: "odometer", label: "Odometer", type: "number", min: 0 },
  { name: "bike_notes", label: "Maintenance / modification notes", type: "textarea" },
  { name: "city", label: "City" },
  { name: "address", label: "Address", type: "textarea" },
  { name: "notes", label: "Notes", type: "textarea" },
  { name: "bike_id", label: "Bike", type: "hidden" },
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
    .select("id,name,phone,address,city,notes,created_at,motorcycles(id,make,model,registration_number,engine_number,chassis_number,odometer,notes)")
    .order("created_at", { ascending: false });

  if (q) {
    query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%`);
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
        <ModalForm triggerLabel="+ Add customer & bike" title="Add customer and bike" fields={fields} action={saveCustomer} />
      </header>

      <form className={styles.toolbar}>
        <input name="q" defaultValue={q} placeholder="Search name or phone..." />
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
                <td>
                  <strong>{customer.name}</strong>
                  <small>
                    {customer.motorcycles?.[0]
                      ? `${customer.motorcycles[0].make} ${customer.motorcycles[0].model}`.trim()
                      : "No bike"}
                  </small>
                </td>
                <td>{customer.phone}</td>
                <td>{customer.city || customer.address || "—"}</td>
                <td>{new Date(customer.created_at).toLocaleDateString("en-PK")}</td>
                <td>
                  <span className={styles.edit}>
                    <ModalForm
                      triggerLabel="Edit"
                      title={`Edit ${customer.name}`}
                      fields={fields}
                      action={saveCustomer}
                      initialValues={{
                        id: customer.id,
                        name: customer.name,
                        phone: customer.phone,
                        city: customer.city ?? "",
                        address: customer.address ?? "",
                        notes: customer.notes ?? "",
                        bike_id: customer.motorcycles?.[0]?.id ?? "",
                        bike: customer.motorcycles?.[0]
                          ? `${customer.motorcycles[0].make} ${customer.motorcycles[0].model}`.trim()
                          : "",
                        registration_number: customer.motorcycles?.[0]?.registration_number ?? "",
                        engine_number: customer.motorcycles?.[0]?.engine_number ?? "",
                        chassis_number: customer.motorcycles?.[0]?.chassis_number ?? "",
                        odometer: customer.motorcycles?.[0]?.odometer?.toString() ?? "0",
                        bike_notes: customer.motorcycles?.[0]?.notes ?? "",
                      }}
                    />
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
