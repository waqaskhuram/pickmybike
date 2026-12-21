import { logout } from "../auth/actions";
import { requireAdmin } from "../../../lib/crm/auth";
import { Sidebar } from "../../../components/crm/sidebar";
import styles from "./layout.module.css";

export default async function AuthenticatedCrmLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { profile } = await requireAdmin();

  return (
    <div className={styles.shell}>
      <Sidebar profile={profile} logoutAction={logout} />
      <div className={styles.content}>{children}</div>
    </div>
  );
}
