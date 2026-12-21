"use client";

import { useState } from "react";
import styles from "./modal-form.module.css";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "date" | "datetime-local" | "textarea" | "select" | "hidden";
  options?: Array<{ value: string; label: string }>;
  required?: boolean;
  value?: string;
  min?: number;
};

type ModalFormProps = {
  triggerLabel: string;
  title: string;
  fields: Field[];
  action: (formData: FormData) => Promise<void>;
  initialValues?: Record<string, string>;
};

export function ModalForm({
  triggerLabel,
  title,
  fields,
  action,
  initialValues,
}: ModalFormProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={styles.trigger} onClick={() => setOpen(true)}>
        {triggerLabel}
      </button>
      {open ? (
        <div className={styles.backdrop} role="presentation" onMouseDown={() => setOpen(false)}>
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <p>CRM management</p>
                <h2 id="modal-title">{title}</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
                ×
              </button>
            </header>
            <form action={action} onSubmit={() => setOpen(false)}>
              {initialValues?.id ? (
                <input type="hidden" name="id" value={initialValues.id} />
              ) : null}
              <div className={styles.grid}>
                {fields.map((field) => {
                  const value = initialValues?.[field.name] ?? field.value ?? "";
                  if (field.type === "hidden") {
                    return (
                      <input
                        type="hidden"
                        name={field.name}
                        value={value}
                        key={field.name}
                      />
                    );
                  }
                  return (
                    <label
                      className={field.type === "textarea" ? styles.full : ""}
                      key={field.name}
                    >
                      {field.label}
                      {field.type === "textarea" ? (
                        <textarea name={field.name} defaultValue={value} required={field.required} />
                      ) : field.type === "select" ? (
                        <select name={field.name} defaultValue={value} required={field.required}>
                          {field.options?.map((option) => (
                            <option value={option.value} key={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          name={field.name}
                          type={field.type ?? "text"}
                          defaultValue={value}
                          required={field.required}
                          min={field.min}
                        />
                      )}
                    </label>
                  );
                })}
              </div>
              <footer>
                <button type="button" onClick={() => setOpen(false)}>Cancel</button>
                <button type="submit" className={styles.submit}>Save record</button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
