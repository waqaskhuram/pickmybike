"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import styles from "./sidebar.module.css";

type SidebarProps = {
  profile: {
    email: string;
    full_name: string | null;
  };
  logoutAction: () => Promise<void>;
};

const availableItems = [
  { label: "Dashboard", href: "/crm/dashboard" },
  { label: "Customers", href: "/crm/customers" },
  { label: "Motorcycles", href: "/crm/motorcycles" },
  { label: "Job cards", href: "/crm/job-cards" },
  { label: "Invoices", href: "/crm/invoices" },
  { label: "Payments", href: "/crm/payments" },
  { label: "Reports", href: "/crm/reports" },
  { label: "Settings", href: "/crm/settings" },
];

const upcomingItems: string[] = [];

export function Sidebar({ profile, logoutAction }: SidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const displayName = profile.full_name || profile.email;
  const initials = getInitials(displayName);

  return (
    <>
      <header className={styles.mobileHeader}>
        <Link href="/crm/dashboard" className={styles.mobileBrand}>
          <span>PMB</span>
          Pick My Bike
        </Link>
        <button
          type="button"
          className={styles.menuButton}
          aria-label="Toggle CRM navigation"
          aria-expanded={open}
          aria-controls="crm-sidebar"
          onClick={() => setOpen((value) => !value)}
        >
          <i />
          <i />
          <i />
        </button>
      </header>

      {open ? (
        <button
          type="button"
          className={styles.overlay}
          aria-label="Close CRM navigation"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        id="crm-sidebar"
        className={`${styles.sidebar} ${open ? styles.open : ""}`}
      >
        <div>
          <Link href="/crm/dashboard" className={styles.brand}>
            <span className={styles.brandMark}>PMB</span>
            <span>
              <strong>Pick My Bike</strong>
              <small>Workshop CRM</small>
            </span>
          </Link>

          <p className={styles.sectionLabel}>Workspace</p>
          <nav aria-label="CRM navigation">
            {availableItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/crm/dashboard" &&
                  pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  href={item.href}
                  key={item.href}
                  className={`${styles.navItem} ${active ? styles.active : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span>{item.label.charAt(0)}</span>
                  {item.label}
                </Link>
              );
            })}

            <p className={styles.sectionLabel}>Management</p>
            {upcomingItems.map((item) => (
              <span
                className={`${styles.navItem} ${styles.disabled}`}
                key={item}
                aria-disabled="true"
                title={`${item} will be available in the next CRM phase`}
              >
                <span>{item.charAt(0)}</span>
                {item}
              </span>
            ))}
          </nav>
        </div>

        <div className={styles.account}>
          <div className={styles.avatar}>{initials}</div>
          <div className={styles.identity}>
            <strong>{displayName}</strong>
            <small>Administrator</small>
          </div>
          <form action={logoutAction}>
            <button type="submit" className={styles.logout}>
              Logout
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PM";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
