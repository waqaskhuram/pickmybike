"use client";

import Link from "next/link";
import styles from "../../app/crm/(authenticated)/invoices/[id]/invoice.module.css";

type InvoiceActionsProps = {
  id: string;
  deleteAction: (formData: FormData) => Promise<void>;
};

export function InvoiceActions({ id, deleteAction }: InvoiceActionsProps) {
  return (
    <div className={styles.actions}>
      <Link className={styles.editLink} href={`/crm/invoices/${id}/edit`}>Edit invoice</Link>
      <form action={deleteAction} onSubmit={(event) => {
        if (!window.confirm("Remove this invoice? This cannot be undone.")) {
          event.preventDefault();
        }
      }}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" className={styles.removeButton}>Remove invoice</button>
      </form>
    </div>
  );
}
