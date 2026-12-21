import { requireAdmin } from "../../../../lib/crm/auth";
import { saveJobCard, saveJobItem } from "../../../../lib/crm/management";
import { ModalForm, type Field } from "../../../../components/crm/modal-form";
import styles from "../management.module.css";

const statuses = ["received", "inspecting", "quoted", "approved", "in_progress", "ready", "completed", "cancelled"];

export default async function JobCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { q = "", status = "" } = await searchParams;
  let query = supabase
    .from("job_cards")
    .select("*,customers(name,phone),motorcycles(make,model,registration_number)")
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  if (q) query = query.or(`job_number.ilike.%${q}%,requested_work.ilike.%${q}%`);

  const [jobsResult, customersResult, motorcyclesResult, itemsResult] = await Promise.all([
    query,
    supabase.from("customers").select("id,name,phone").order("name"),
    supabase.from("motorcycles").select("id,customer_id,make,model,registration_number").order("registration_number"),
    supabase.from("job_items").select("job_card_id"),
  ]);
  if (jobsResult.error) throw jobsResult.error;
  if (customersResult.error) throw customersResult.error;
  if (motorcyclesResult.error) throw motorcyclesResult.error;
  if (itemsResult.error) throw itemsResult.error;

  const customers = customersResult.data ?? [];
  const motorcycles = motorcyclesResult.data ?? [];
  const jobs = jobsResult.data ?? [];
  const itemCounts = (itemsResult.data ?? []).reduce<Record<string, number>>(
    (counts, item) => {
      counts[item.job_card_id] = (counts[item.job_card_id] ?? 0) + 1;
      return counts;
    },
    {},
  );
  const fields: Field[] = [
    { name: "customer_id", label: "Customer", type: "select", required: true, options: customers.map((item) => ({ value: item.id, label: `${item.name} · ${item.phone}` })) },
    { name: "motorcycle_id", label: "Motorcycle", type: "select", required: true, options: motorcycles.map((item) => ({ value: item.id, label: `${item.make} ${item.model} · ${item.registration_number}` })) },
    { name: "requested_work", label: "Requested work", type: "textarea", required: true },
    { name: "inspection_notes", label: "Inspection", type: "textarea" },
    { name: "pickup_address", label: "Pickup address" },
    { name: "pickup_date", label: "Pickup date", type: "datetime-local" },
    { name: "delivery_address", label: "Delivery address" },
    { name: "delivery_date", label: "Delivery date", type: "datetime-local" },
    { name: "status", label: "Status", type: "select", required: true, options: statuses.map((value) => ({ value, label: value.replace("_", " ") })) },
    { name: "estimated_expense", label: "Estimated expense", type: "number", min: 0 },
    { name: "actual_expense", label: "Actual expense", type: "number", min: 0 },
  ];

  const itemFields: Field[] = [
    { name: "job_card_id", label: "Job card", type: "hidden" },
    {
      name: "item_type",
      label: "Item type",
      type: "select",
      required: true,
      options: ["part", "labour", "maintenance", "modification", "pickup", "delivery", "other"].map((value) => ({
        value,
        label: value.charAt(0).toUpperCase() + value.slice(1),
      })),
    },
    {
      name: "cost_type",
      label: "Cost stage",
      type: "select",
      required: true,
      options: [
        { value: "estimated", label: "Estimated" },
        { value: "actual", label: "Actual" },
      ],
    },
    { name: "description", label: "Description", required: true },
    { name: "quantity", label: "Quantity", type: "number", required: true, value: "1" },
    { name: "unit_price", label: "Unit price", type: "number", required: true, value: "0", min: 0 },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>Workshop operations</p><h1>Job cards</h1><p>Create, track and update motorcycle workshop jobs.</p></div>
        <ModalForm triggerLabel="+ Create job card" title="Create job card" fields={fields} action={saveJobCard} />
      </header>
      <form className={styles.toolbar}>
        <input name="q" defaultValue={q} placeholder="Search job number or requested work..." />
        <select name="status" defaultValue={status}>
          <option value="">All statuses</option>
          {statuses.map((item) => <option value={item} key={item}>{item.replace("_", " ")}</option>)}
        </select>
        <button type="submit">Filter</button>
      </form>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Job</th><th>Customer / bike</th><th>Requested work</th><th>Status</th><th>Expense</th><th>Actions</th></tr></thead>
          <tbody>{jobs.map((job) => (
            <tr key={job.id}>
              <td><strong>{job.job_number}</strong><small>{new Date(job.created_at).toLocaleDateString("en-PK")}</small></td>
              <td><strong>{job.customers?.name || "—"}</strong><small>{job.motorcycles?.make} {job.motorcycles?.model} · {job.motorcycles?.registration_number}</small></td>
              <td>{job.requested_work}</td>
              <td><span className={styles.status}>{job.status.replace("_", " ")}</span></td>
              <td>PKR {Number(job.actual_expense || job.estimated_expense).toLocaleString("en-PK")}</td>
              <td>
                <span className={styles.edit}><ModalForm triggerLabel="Edit" title={`Edit ${job.job_number}`} fields={fields} action={saveJobCard} initialValues={job} /></span>
                {" "}
                <span className={styles.edit}><ModalForm triggerLabel={`+ Item (${itemCounts[job.id] ?? 0})`} title={`Add item to ${job.job_number}`} fields={itemFields} action={saveJobItem} initialValues={{ job_card_id: job.id }} /></span>
              </td>
            </tr>
          ))}</tbody>
        </table>
        {jobs.length === 0 ? <p className={styles.empty}>No job cards found.</p> : null}
      </div>
    </main>
  );
}
