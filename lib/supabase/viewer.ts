import { cache } from "react"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

/**
 * The signed-in dashboard user, and whether they are listed in
 * `dashboard_members`. Cached per request, so the layout and the page share
 * one lookup. Sends anyone who isn't signed in to /login.
 */
export const getViewer = cache(async () => {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  if (!auth?.claims) redirect("/login")

  const email = typeof auth.claims.email === "string" ? auth.claims.email : ""
  const { data: member } = await supabase
    .from("dashboard_members")
    .select("email")
    .eq("email", email.toLowerCase())
    .maybeSingle()

  return { supabase, email, isMember: Boolean(member) }
})
