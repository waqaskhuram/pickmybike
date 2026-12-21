import { redirect } from "next/navigation";
import { createClient } from "../supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) redirect("/crm/login");

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  if (profile?.role !== "admin" || !profile.is_active) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;
    redirect("/crm/login?error=unauthorized");
  }

  return { user, profile, supabase };
}
