"use client";

import { useState } from "react";
import styles from "./invoice-form.module.css";

type InvoiceFormProps = {
  customers: Array<{ id: string; name: string; phone: string }>;
  jobs: Array<{ id: string; job_number: string; customer_id: string }>;
  action: (formData: FormData) => Promise<void>;
  initialData?: {
    id: string;
    customer_id: string;
    job_card_id: string | null;
    issue_date: string;
    due_date: string | null;
    items: Row[];
  };
};

type Row = {
  item_type: string;
  description: string;
  quantity: string;
  unit_price: string;
  discount: string;
  tax_rate: string;
};

const emptyRow: Row = {
  item_type: "labour",
  description: "",
  quantity: "1",
  unit_price: "0",
  discount: "0",
  tax_rate: "0",
};

export function InvoiceForm({ customers, jobs, action, initialData }: InvoiceFormProps) {
  const [rows, setRows] = useState<Row[]>(initialData?.items ?? [emptyRow]);
  const [customerId, setCustomerId] = useState(initialData?.customer_id ?? "");

  return (
    <form action={action} className={styles.form}>
      {initialData ? <input type="hidden" name="id" value={initialData.id} /> : null}
      <div className={styles.topGrid}>
        <label>
          Customer
          <select name="customer_id" required value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
            <option value="">Select customer</option>
            {customers.map((customer) => (
              <option value={customer.id} key={customer.id}>{customer.name} · {customer.phone}</option>
            ))}
          </select>
        </label>
        <label>
          Job card
          <select name="job_card_id" defaultValue={initialData?.job_card_id ?? ""}>
            <option value="">No linked job card</option>
            {jobs
              .filter((job) => !customerId || job.customer_id === customerId)
              .map((job) => (
                <option value={job.id} key={job.id}>{job.job_number}</option>
              ))}
          </select>
        </label>
        <label>
          Issue date
          <input
            name="issue_date"
            type="date"
            required
            defaultValue={initialData?.issue_date ?? new Date().toISOString().slice(0, 10)}
          />
        </label>
        <label>
          Due date
          <input name="due_date" type="date" defaultValue={initialData?.due_date ?? ""} />
        </label>
      </div>

      <div className={styles.items}>
        <div className={styles.itemsHeader}>
          <div><p>Invoice items</p><h2>Itemised charges</h2></div>
          <button type="button" onClick={() => setRows((current) => [...current, emptyRow])}>+ Add item</button>
        </div>
        {rows.map((row, index) => (
          <div className={styles.row} key={index}>
            <select name="item_type" value={row.item_type} onChange={(event) => update(index, "item_type", event.target.value)} required>
              {["part", "labour", "maintenance", "modification", "pickup", "delivery", "other"].map((value) => (
                <option value={value} key={value}>{value}</option>
              ))}
            </select>
            <input name="description" value={row.description} onChange={(event) => update(index, "description", event.target.value)} placeholder="Description" required />
            <input name="quantity" type="number" min="0.01" step="0.01" value={row.quantity} onChange={(event) => update(index, "quantity", event.target.value)} required />
            <input name="unit_price" type="number" min="0" step="0.01" value={row.unit_price} onChange={(event) => update(index, "unit_price", event.target.value)} required />
            <input name="discount" type="number" min="0" step="0.01" value={row.discount} onChange={(event) => update(index, "discount", event.target.value)} required />
            <input name="tax_rate" type="number" min="0" max="100" step="0.01" value={row.tax_rate} onChange={(event) => update(index, "tax_rate", event.target.value)} required />
            <button type="button" aria-label="Remove item" onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}>×</button>
          </div>
        ))}
        <p className={styles.help}>Enter item discount and tax percentage. Totals are calculated by Supabase.</p>
      </div>

      <button type="submit" className={styles.submit}>
        {initialData ? "Save invoice" : "Create invoice"}
      </button>
    </form>
  );

  function update(index: number, key: keyof Row, value: string) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    );
  }
}
