import { logout } from "../auth/actions";
import { requireAdmin } from "../../../lib/crm/auth";
import styles from "./dashboard.module.css";

export default async function DashboardPage() {
  const { profile } = await requireAdmin();

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.kicker}>CRM access verified</p>
        <h1>Administrator dashboard</h1>
        <p>
          Signed in as {profile.full_name || profile.email}. Supabase session and
          admin profile verification are active.
        </p>
        <form action={logout}>
          <button type="submit">Secure logout</button>
        </form>
      </section>
    </main>
  );
}
