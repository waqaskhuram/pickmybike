import { requireAdmin } from "../../../../lib/crm/auth";
import { saveMotorcycle } from "../../../../lib/crm/management";
import { ModalForm, type Field } from "../../../../components/crm/modal-form";
import styles from "../management.module.css";

export default async function MotorcyclesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { q = "" } = await searchParams;
  const [customerResult, motorcycleResult] = await Promise.all([
    supabase.from("customers").select("id,name,phone").order("name"),
    supabase.from("motorcycles").select("*,customers(name,phone)").order("created_at", { ascending: false }),
  ]);
  if (customerResult.error) throw customerResult.error;
  if (motorcycleResult.error) throw motorcycleResult.error;

  const customers = customerResult.data ?? [];
  const allMotorcycles = motorcycleResult.data ?? [];
  const motorcycles = q
    ? allMotorcycles.filter((bike) =>
        `${bike.make} ${bike.model} ${bike.registration_number} ${bike.engine_number ?? ""} ${bike.chassis_number ?? ""}`
          .toLowerCase().includes(q.toLowerCase()),
      )
    : allMotorcycles;

  const fields: Field[] = [
    {
      name: "customer_id",
      label: "Owner",
      type: "select",
      required: true,
      options: customers.map((customer) => ({
        value: customer.id,
        label: `${customer.name} · ${customer.phone}`,
      })),
    },
    { name: "bike", label: "Bike (make and model)", required: true },
    { name: "registration_number", label: "Registration number", required: true },
    { name: "engine_number", label: "Engine number" },
    { name: "chassis_number", label: "Chassis number" },
    { name: "odometer", label: "Odometer", type: "number", min: 0 },
    { name: "notes", label: "Maintenance / modification notes", type: "textarea" },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>Vehicle records</p><h1>Motorcycles</h1><p>Manage ownership, identification and maintenance history.</p></div>
        <ModalForm triggerLabel="+ Add motorcycle" title="Add motorcycle" fields={fields} action={saveMotorcycle} />
      </header>
      <form className={styles.toolbar}>
        <input name="q" defaultValue={q} placeholder="Search make, model or registration..." />
        <button type="submit">Search</button>
      </form>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Motorcycle</th><th>Owner</th><th>Registration</th><th>Odometer</th><th>Actions</th></tr></thead>
          <tbody>{motorcycles.map((bike) => (
            <tr key={bike.id}>
              <td><strong>{bike.make} {bike.model}</strong><small>{bike.engine_number || "No engine number"}</small></td>
              <td>{bike.customers?.name || "—"}<small>{bike.customers?.phone || ""}</small></td>
              <td>{bike.registration_number}</td>
              <td>{bike.odometer} km</td>
              <td>
                <span className={styles.edit}>
                  <ModalForm
                    triggerLabel="Edit"
                    title={`Edit ${bike.make} ${bike.model}`}
                    fields={fields}
                    action={saveMotorcycle}
                    initialValues={{
                      ...bike,
                      bike: `${bike.make} ${bike.model}`.trim(),
                    }}
                  />
                </span>
              </td>
            </tr>
          ))}</tbody>
        </table>
        {motorcycles.length === 0 ? <p className={styles.empty}>No motorcycles found.</p> : null}
      </div>
    </main>
  );
}
