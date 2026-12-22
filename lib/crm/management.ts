"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "./auth";

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function number(formData: FormData, name: string) {
  const value = Number(text(formData, name));
  return Number.isFinite(value) ? value : 0;
}

function optional(formData: FormData, name: string) {
  const value = text(formData, name);
  return value || null;
}

function nonNegative(formData: FormData, name: string, label: string) {
  const value = number(formData, name);
  if (value < 0) {
    throw new Error(`${label} cannot be negative.`);
  }
  return value;
}

function bikeParts(formData: FormData) {
  const bike = text(formData, "bike");
  const separator = bike.indexOf(" ");

  if (separator === -1) {
    return { make: bike, model: "" };
  }

  return {
    make: bike.slice(0, separator).trim(),
    model: bike.slice(separator + 1).trim(),
  };
}

export async function saveCustomer(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optional(formData, "id");
  const name = text(formData, "name");
  const phone = text(formData, "phone");
  const bike = text(formData, "bike");
  const registration_number = text(formData, "registration_number");

  if (!name || !phone || !bike || !registration_number) {
    throw new Error("Customer name, phone, bike and registration number are required.");
  }

  const values = {
    name,
    phone,
    address: optional(formData, "address"),
    city: optional(formData, "city"),
    notes: optional(formData, "notes"),
  };

  let customerId = id;

  if (id) {
    const { error } = await supabase.from("customers").update(values).eq("id", id);
    if (error) throw error;
  } else {
    const { data, error } = await supabase
      .from("customers")
      .insert(values)
      .select("id")
      .single();
    if (error) throw error;
    customerId = data.id;
  }

  if (!customerId) {
    throw new Error("Could not determine the customer record.");
  }

  const bikeId = optional(formData, "bike_id");
  const bikeValues = {
    customer_id: customerId,
    ...bikeParts(formData),
    registration_number,
    engine_number: optional(formData, "engine_number"),
    chassis_number: optional(formData, "chassis_number"),
    odometer: nonNegative(formData, "odometer", "Odometer"),
    notes: optional(formData, "bike_notes"),
  };

  const bikeQuery = bikeId
    ? supabase.from("motorcycles").update(bikeValues).eq("id", bikeId)
    : supabase.from("motorcycles").insert(bikeValues);
  const { error: bikeError } = await bikeQuery;
  if (bikeError) {
    if (!id && customerId) {
      const { error: cleanupError } = await supabase
        .from("customers")
        .delete()
        .eq("id", customerId);
      if (cleanupError) {
        throw new Error(
          `Could not save motorcycle: ${bikeError.message}. Could not remove incomplete customer: ${cleanupError.message}`,
        );
      }
    }
    throw bikeError;
  }

  revalidatePath("/crm/customers");
  revalidatePath("/crm/motorcycles");
  revalidatePath("/crm/dashboard");
}

export async function saveMotorcycle(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optional(formData, "id");
  const customer_id = text(formData, "customer_id");
  const bike = text(formData, "bike");
  const registration_number = text(formData, "registration_number");

  if (!customer_id || !bike || !registration_number) {
    throw new Error("Customer, bike and registration number are required.");
  }

  const values = {
    customer_id,
    ...bikeParts(formData),
    registration_number,
    engine_number: optional(formData, "engine_number"),
    chassis_number: optional(formData, "chassis_number"),
    odometer: nonNegative(formData, "odometer", "Odometer"),
    notes: optional(formData, "notes"),
  };

  const query = id
    ? supabase.from("motorcycles").update(values).eq("id", id)
    : supabase.from("motorcycles").insert(values);
  const { error } = await query;
  if (error) throw error;

  revalidatePath("/crm/motorcycles");
  revalidatePath("/crm/dashboard");
}

export async function saveJobCard(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optional(formData, "id");
  const customer_id = text(formData, "customer_id");
  const motorcycle_id = text(formData, "motorcycle_id");
  const requested_work = text(formData, "requested_work");

  if (!customer_id || !motorcycle_id || !requested_work) {
    throw new Error("Customer, motorcycle and requested work are required.");
  }

  const { data: motorcycle, error: motorcycleError } = await supabase
    .from("motorcycles")
    .select("id")
    .eq("id", motorcycle_id)
    .eq("customer_id", customer_id)
    .maybeSingle();
  if (motorcycleError) throw motorcycleError;
  if (!motorcycle) {
    throw new Error("The selected motorcycle does not belong to this customer.");
  }

  const values = {
    customer_id,
    motorcycle_id,
    pickup_address: optional(formData, "pickup_address"),
    pickup_date: optional(formData, "pickup_date"),
    delivery_address: optional(formData, "delivery_address"),
    delivery_date: optional(formData, "delivery_date"),
    requested_work,
    inspection_notes: optional(formData, "inspection_notes"),
    status: text(formData, "status") || "received",
    estimated_expense: nonNegative(formData, "estimated_expense", "Estimated expense"),
    actual_expense: nonNegative(formData, "actual_expense", "Actual expense"),
  };

  const query = id
    ? supabase.from("job_cards").update(values).eq("id", id)
    : supabase.from("job_cards").insert(values);
  const { error } = await query;
  if (error) throw error;

  revalidatePath("/crm/job-cards");
  revalidatePath("/crm/dashboard");
}

export async function saveJobItem(formData: FormData) {
  const { supabase } = await requireAdmin();
  const job_card_id = text(formData, "job_card_id");
  const item_type = text(formData, "item_type");
  const cost_type = text(formData, "cost_type");
  const description = text(formData, "description");
  const quantity = number(formData, "quantity");
  const unit_price = number(formData, "unit_price");

  if (
    !job_card_id ||
    !item_type ||
    !cost_type ||
    !description ||
    quantity <= 0 ||
    unit_price < 0
  ) {
    throw new Error("Complete the job item with a positive quantity.");
  }

  const { error } = await supabase.from("job_items").insert({
    job_card_id,
    item_type,
    cost_type,
    description,
    quantity,
    unit_price,
  });
  if (error) throw error;

  revalidatePath("/crm/job-cards");
}

export async function saveInvoice(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optional(formData, "id");
  const customer_id = text(formData, "customer_id");
  const job_card_id = optional(formData, "job_card_id");
  const issue_date = text(formData, "issue_date");
  const due_date = optional(formData, "due_date");
  const itemTypes = formData.getAll("item_type").map(String);
  const descriptions = formData.getAll("description").map(String);
  const quantities = formData.getAll("quantity").map(String);
  const unitPrices = formData.getAll("unit_price").map(String);
  const discounts = formData.getAll("discount").map(String);
  const taxRates = formData.getAll("tax_rate").map(String);

  if (!customer_id || !issue_date || itemTypes.length === 0) {
    throw new Error("Customer, issue date and at least one item are required.");
  }

  const items = itemTypes.map((item_type, index) => {
    const quantity = Number(quantities[index] ?? 0);
    const unit_price = Number(unitPrices[index] ?? 0);
    const discount = Number(discounts[index] ?? 0);
    const tax_rate = Number(taxRates[index] ?? 0);
    const description = String(descriptions[index] ?? "").trim();

    if (
      !description ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(unit_price) ||
      unit_price < 0 ||
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > quantity * unit_price ||
      !Number.isFinite(tax_rate) ||
      tax_rate < 0 ||
      tax_rate > 100
    ) {
      throw new Error("Check invoice item quantities, prices, discounts and tax.");
    }

    return { item_type, description, quantity, unit_price, discount, tax_rate };
  });

  let invoiceId = id;

  if (id) {
    const { error } = await supabase
      .from("invoices")
      .update({ customer_id, job_card_id, issue_date, due_date })
      .eq("id", id);
    if (error) throw error;
  } else {
    const { data: invoice, error } = await supabase
      .from("invoices")
      .insert({
        customer_id,
        job_card_id,
        issue_date,
        due_date,
        currency: "PKR",
        status: "issued",
      })
      .select("id")
      .single();
    if (error) throw error;
    invoiceId = invoice.id;
  }

  if (!invoiceId) {
    throw new Error("Could not determine the invoice record.");
  }

  if (id) {
    const { data: insertedItems, error: itemError } = await supabase
      .from("invoice_items")
      .insert(items.map((item) => ({ ...item, invoice_id: invoiceId })))
      .select("id");
    if (itemError) throw itemError;

    const insertedIds = (insertedItems ?? []).map((item) => item.id);
    const { error: oldItemsError } = await supabase
      .from("invoice_items")
      .delete()
      .eq("invoice_id", invoiceId)
      .not("id", "in", `(${insertedIds.join(",")})`);
    if (oldItemsError) {
      const { error: cleanupError } = await supabase
        .from("invoice_items")
        .delete()
        .in("id", insertedIds);
      if (cleanupError) {
        throw new Error(
          `Could not replace invoice items: ${oldItemsError.message}. Could not clean up inserted items: ${cleanupError.message}`,
        );
      }
      throw oldItemsError;
    }
  } else {
    const { error: itemError } = await supabase
      .from("invoice_items")
      .insert(items.map((item) => ({ ...item, invoice_id: invoiceId })));
    if (itemError) {
      await supabase.from("invoices").delete().eq("id", invoiceId);
      throw itemError;
    }
  }

  revalidatePath("/crm/invoices");
  revalidatePath("/crm/dashboard");
  redirect(`/crm/invoices/${invoiceId}`);
}

export async function deleteInvoice(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  if (!id) {
    throw new Error("Invoice ID is required.");
  }

  const { error } = await supabase.from("invoices").delete().eq("id", id);
  if (error) throw error;

  revalidatePath("/crm/invoices");
  revalidatePath("/crm/dashboard");
  redirect("/crm/invoices");
}

export async function savePayment(formData: FormData) {
  const { supabase } = await requireAdmin();
  const invoice_id = text(formData, "invoice_id");
  const account_id = text(formData, "account_id");
  const amount = number(formData, "amount");
  const payment_method = text(formData, "payment_method");
  const payment_date = text(formData, "payment_date");
  const transaction_reference = optional(formData, "transaction_reference");

  if (
    !invoice_id ||
    !account_id ||
    amount <= 0 ||
    !payment_method ||
    !payment_date ||
    (payment_method === "bank_transfer" && !transaction_reference)
  ) {
    throw new Error("Complete the payment, including a bank transaction reference.");
  }

  const { error } = await supabase.from("payments").insert({
    invoice_id,
    account_id,
    amount,
    payment_method,
    payment_date,
    transaction_reference,
    notes: optional(formData, "notes"),
  });
  if (error) throw error;

  revalidatePath("/crm/payments");
  revalidatePath("/crm/invoices");
  revalidatePath("/crm/dashboard");
  redirect("/crm/payments");
}

export async function savePaymentAccount(formData: FormData) {
  const { supabase } = await requireAdmin();
  const name = text(formData, "name");
  const account_type = text(formData, "account_type");
  if (!name || !account_type) {
    throw new Error("Account name and type are required.");
  }

  const { error } = await supabase.from("payment_accounts").insert({
    name,
    account_type,
    bank_name: optional(formData, "bank_name"),
    account_title: optional(formData, "account_title"),
    account_number: optional(formData, "account_number"),
    iban: optional(formData, "iban"),
  });
  if (error) throw error;

  revalidatePath("/crm/payments");
  redirect("/crm/payments");
}

export async function saveBusinessSettings(formData: FormData) {
  const { supabase } = await requireAdmin();
  const business_name = text(formData, "business_name");
  if (!business_name) {
    throw new Error("Business name is required.");
  }

  const { error } = await supabase.from("business_settings").upsert(
    {
      id: 1,
      business_name,
      address: optional(formData, "address"),
      phone: optional(formData, "phone"),
      email: optional(formData, "email"),
      logo_url: optional(formData, "logo_url"),
      invoice_footer: optional(formData, "invoice_footer"),
      currency: "PKR",
    },
    { onConflict: "id" },
  );
  if (error) throw error;

  revalidatePath("/crm/settings");
  revalidatePath("/crm/invoices");
  redirect("/crm/settings");
}
