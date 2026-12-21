"use server";

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/crm/login?error=missing_fields");
  }

  const supabase = await createClient();
  const {
    data: { user: signedInUser },
    error: signInError,
  } = await supabase.auth.signInWithPassword({ email, password });

  if (signInError) {
    redirect("/crm/login?error=invalid_credentials");
  }

  if (!signedInUser) {
    redirect("/crm/login?error=unauthorized");
  }

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("role,is_active")
    .eq("id", signedInUser.id)
    .maybeSingle();

  if (profileError) throw profileError;

  if (profile?.role !== "admin" || !profile.is_active) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;
    redirect("/crm/login?error=unauthorized");
  }

  redirect("/crm/dashboard");
}
