import { requireAdmin } from "../../../../lib/crm/auth";
import { getDashboardMetrics } from "../../../../lib/crm/dashboard";
import styles from "./dashboard.module.css";

export default async function DashboardPage() {
  const { profile, supabase } = await requireAdmin();
  const metrics = await getDashboardMetrics(supabase);
  const displayName = profile.full_name || profile.email;

  const cards = [
    { label: "Total customers", value: metrics.totalCustomers, tone: "orange" },
    { label: "Motorcycles", value: metrics.totalMotorcycles, tone: "blue" },
    { label: "Active job cards", value: metrics.activeJobCards, tone: "amber" },
    { label: "Completed jobs", value: metrics.completedJobs, tone: "green" },
    { label: "Total invoices", value: metrics.totalInvoices, tone: "violet" },
    {
      label: "Revenue",
      value: formatCurrency(metrics.revenue),
      tone: "green",
    },
    {
      label: "Outstanding",
      value: formatCurrency(metrics.outstanding),
      tone: "red",
    },
    {
      label: "Cash collections",
      value: formatCurrency(metrics.cashCollections),
      tone: "orange",
    },
    {
      label: "Bank collections",
      value: formatCurrency(metrics.bankCollections),
      tone: "blue",
    },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>Workshop overview</p>
          <h1>Welcome back, {displayName}</h1>
          <p>Here is the current state of your motorcycle workshop.</p>
        </div>
        <span className={styles.liveBadge}>
          <i />
          Live data
        </span>
      </header>

      <section className={styles.metrics} aria-label="CRM metrics">
        {cards.map((card) => (
          <article className={styles.metricCard} key={card.label}>
            <span className={`${styles.icon} ${styles[card.tone]}`}>
              {getMetricInitial(card.label)}
            </span>
            <div>
              <p>{card.label}</p>
              <strong>{card.value}</strong>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getMetricInitial(label: string) {
  return label.charAt(0).toUpperCase();
}
