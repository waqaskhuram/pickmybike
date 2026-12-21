import { updateSession } from "./lib/supabase/middleware";

export async function middleware(request: Parameters<typeof updateSession>[0]) {
  return updateSession(request);
}

export const config = {
  matcher: ["/crm/:path*"],
};
