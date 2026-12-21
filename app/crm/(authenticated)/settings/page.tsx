import { requireAdmin } from "../../../../lib/crm/auth";
import { saveBusinessSettings } from "../../../../lib/crm/management";
import styles from "./settings.module.css";

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const [settingsResult, accountsResult] = await Promise.all([
    supabase.from("business_settings").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("payment_accounts")
      .select("id,name,account_type,bank_name,account_title,account_number,iban,is_active")
      .order("name"),
  ]);
  if (settingsResult.error) throw settingsResult.error;
  if (accountsResult.error) throw accountsResult.error;

  const settings = settingsResult.data;
  const accounts = accountsResult.data ?? [];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p>Business configuration</p>
          <h1>Settings</h1>
          <span>Manage the information printed on invoices and your receiving accounts.</span>
        </div>
      </header>

      <form action={saveBusinessSettings} className={styles.form}>
        <section>
          <h2>Business information</h2>
          <div className={styles.grid}>
            <label>
              Business name
              <input name="business_name" defaultValue={settings?.business_name ?? "Pick My Bike"} required />
            </label>
            <label>
              Phone
              <input name="phone" type="tel" defaultValue={settings?.phone ?? ""} />
            </label>
            <label>
              Email
              <input name="email" type="email" defaultValue={settings?.email ?? ""} />
            </label>
            <label>
              Currency
              <input value="PKR" readOnly />
            </label>
            <label className={styles.full}>
              Address
              <textarea name="address" defaultValue={settings?.address ?? ""} />
            </label>
            <label className={styles.full}>
              Logo URL
              <input name="logo_url" type="url" defaultValue={settings?.logo_url ?? ""} placeholder="https://..." />
            </label>
            <label className={styles.full}>
              Invoice footer
              <textarea name="invoice_footer" defaultValue={settings?.invoice_footer ?? "Thank you for choosing Pick My Bike."} />
            </label>
          </div>
        </section>
        <button type="submit" className={styles.submit}>Save settings</button>
      </form>

      <section className={styles.accounts}>
        <h2>Receiving accounts</h2>
        <p>Cash and bank accounts are managed from Payments.</p>
        <div className={styles.tableWrap}>
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>Bank</th><th>Account title</th><th>Account number</th><th>Status</th></tr></thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id}>
                  <td>{account.name}</td>
                  <td>{account.account_type}</td>
                  <td>{account.bank_name || "—"}</td>
                  <td>{account.account_title || "—"}</td>
                  <td>{account.account_number || account.iban || "—"}</td>
                  <td>{account.is_active ? "Active" : "Inactive"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {accounts.length === 0 ? <p>No receiving accounts have been added.</p> : null}
        </div>
      </section>
    </main>
  );
}
