"use server"

import { redirect } from "next/navigation"
import { checkBotId } from "botid/server"

import { createClient } from "@/lib/supabase/server"

export type LoginState = { error?: string; email?: string } | undefined

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  // Turn bots away before they reach Supabase. Verified bots get no exception:
  // nobody else should be signing in here.
  const { isBot } = await checkBotId()
  if (isBot) {
    return { error: "This sign-in looked automated, so it was blocked. Reload the page and try again." }
  }

  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")

  if (!email || !password) {
    return { error: "Enter your email and password.", email }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error?.code === "invalid_credentials") {
    return { error: "That email and password don't match an account.", email }
  }
  if (error?.code === "email_not_confirmed") {
    return { error: "Confirm your email address first, then sign in.", email }
  }
  if (error) {
    return { error: "Signing in didn't work just now. Try again in a moment.", email }
  }

  redirect("/dashboard")
}
