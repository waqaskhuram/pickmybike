import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../../../../lib/crm/auth";
import styles from "../../management.module.css";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [customerResult, motorcyclesResult, jobsResult, invoicesResult] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).maybeSingle(),
    supabase.from("motorcycles").select("id,make,model,registration_number,odometer").eq("customer_id", id).order("created_at"),
    supabase.from("job_cards").select("id,job_number,status,requested_work,created_at").eq("customer_id", id).order("created_at", { ascending: false }),
    supabase.from("invoices").select("id,invoice_number,status,payment_status,grand_total,created_at").eq("customer_id", id).order("created_at", { ascending: false }),
  ]);

  if (customerResult.error) throw customerResult.error;
  if (motorcyclesResult.error) throw motorcyclesResult.error;
  if (jobsResult.error) throw jobsResult.error;
  if (invoicesResult.error) throw invoicesResult.error;
  if (!customerResult.data) notFound();

  const customer = customerResult.data;
  const motorcycles = motorcyclesResult.data ?? [];
  const jobs = jobsResult.data ?? [];
  const invoices = invoicesResult.data ?? [];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>Customer profile</p>
          <h1>{customer.name}</h1>
          <p>{customer.phone}{customer.email ? ` · ${customer.email}` : ""}</p>
        </div>
        <Link href="/crm/customers">← Back to customers</Link>
      </header>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Motorcycles</th><th>Registration</th><th>Odometer</th></tr></thead>
          <tbody>{motorcycles.map((bike) => (
            <tr key={bike.id}><td><strong>{bike.make} {bike.model}</strong></td><td>{bike.registration_number}</td><td>{bike.odometer} km</td></tr>
          ))}</tbody>
        </table>
        {motorcycles.length === 0 ? <p className={styles.empty}>No motorcycles recorded.</p> : null}
      </div>

      <h2>Service history</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Job</th><th>Requested work</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>{jobs.map((job) => (
            <tr key={job.id}><td><strong>{job.job_number}</strong></td><td>{job.requested_work}</td><td><span className={styles.status}>{job.status}</span></td><td>{new Date(job.created_at).toLocaleDateString("en-PK")}</td></tr>
          ))}</tbody>
        </table>
        {jobs.length === 0 ? <p className={styles.empty}>No service history.</p> : null}
      </div>

      <h2>Invoice history</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>Invoice</th><th>Status</th><th>Payment</th><th>Total</th></tr></thead>
          <tbody>{invoices.map((invoice) => (
            <tr key={invoice.id}><td><strong>{invoice.invoice_number}</strong></td><td>{invoice.status}</td><td>{invoice.payment_status}</td><td>PKR {Number(invoice.grand_total).toLocaleString("en-PK")}</td></tr>
          ))}</tbody>
        </table>
        {invoices.length === 0 ? <p className={styles.empty}>No invoices recorded.</p> : null}
      </div>
    </main>
  );
}
