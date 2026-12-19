import type { NextRequest } from "next/server"

import { updateSession } from "@/lib/supabase/middleware"

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  // Refresh the Supabase session only where it is used, so the public home
  // page stays static and fast.
  matcher: ["/dashboard/:path*", "/login"],
}
