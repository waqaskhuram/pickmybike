import { NextResponse } from "next/server";
import { createClient } from "../../../../../lib/supabase/server";
import { getReportData } from "../../../../../lib/crm/reports";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError") {
    throw authError;
  }
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role,is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (profile?.role !== "admin" || !profile.is_active) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const to = validDate(url.searchParams.get("to")) ?? new Date().toISOString().slice(0, 10);
  const from = validDate(url.searchParams.get("from")) ?? shiftDate(to, -30);
  const report = await getReportData(supabase, from, to);

  const rows = [
    ["Type", "Reference", "Date", "Method", "Amount", "Status"],
    ...report.invoices.map((invoice) => [
      "Invoice",
      String(invoice.invoice_number ?? ""),
      String(invoice.issue_date ?? ""),
      "",
      String(invoice.grand_total ?? 0),
      String(invoice.payment_status ?? ""),
    ]),
    ...report.payments.map((payment) => [
      "Payment",
      String(payment.transaction_reference ?? ""),
      String(payment.payment_date ?? ""),
      String(payment.payment_method ?? ""),
      String(payment.amount ?? 0),
      "",
    ]),
  ];
  const csv = rows
    .map((row) => row.map(csvCell).join(","))
    .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pick-my-bike-report-${from}-${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

function validDate(value: string | null) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}
