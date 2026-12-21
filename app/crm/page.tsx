import { redirect } from "next/navigation";
import { requireAdmin } from "../../lib/crm/auth";

export default async function CrmPage() {
  await requireAdmin();
  redirect("/crm/dashboard");
}
