import { ArrowUpRightIcon, MailIcon } from "lucide-react"

import { Kolam } from "@/components/kolam"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { profiles, site, timeline } from "@/lib/site"
import { cn } from "@/lib/utils"

const nav = [
  { label: "Work", href: "#work" },
  { label: "Timeline", href: "#timeline" },
  { label: "Contact", href: "#contact" },
]

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8"
const heading = "font-heading text-4xl font-semibold tracking-tight sm:text-5xl"

export default function Page() {
  return (
    <>
      <div className="bg-floor text-floor-foreground">
        <header className={cn(container, "flex h-16 items-center justify-between")}>
          <a href="/" className="text-lg font-semibold max-sm:sr-only">
            {site.name}
          </a>
          <nav aria-label="Main" className="flex items-center gap-1 max-sm:w-full">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-floor-muted transition-colors first:max-sm:-ml-3 hover:text-floor-foreground"
              >
                {item.label}
              </a>
            ))}
            <ThemeToggle className="text-floor-foreground hover:bg-floor-foreground/10 hover:text-floor-foreground max-sm:ml-auto dark:hover:bg-floor-foreground/10" />
          </nav>
        </header>

        <section
          className={cn(
            container,
            "grid items-center gap-12 pt-10 pb-16 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-4 lg:pb-12"
          )}
        >
          <div>
            <h1 className="font-heading text-[clamp(4rem,11vw,8.5rem)] leading-[0.86] font-bold tracking-tight">
              Vinoth
              <br />
              Kannan
            </h1>
            <p className="mt-7 max-w-[34ch] text-xl leading-normal text-pretty text-floor-muted sm:text-2xl">
              Software engineer and founder of Vinkas, building software
              products from Madurai, India.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a
                href={`mailto:${site.email}`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 bg-floor-foreground px-5 text-base text-floor hover:bg-floor-foreground/85"
                )}
              >
                <MailIcon data-icon="inline-start" />
                Send a message
              </a>
              <a
                href="https://linkedin.com/in/vinothkannans"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  "h-11 px-5 text-base hover:bg-floor-foreground/10 hover:text-floor-foreground dark:hover:bg-floor-foreground/10"
                )}
              >
                LinkedIn
                <ArrowUpRightIcon data-icon="inline-end" />
              </a>
            </div>
          </div>
          <Kolam initialSeed={7} />
        </section>
      </div>

      <main>
        <section id="work" className={cn(container, "scroll-mt-8 py-20 sm:py-28")}>
          <h2 className={heading}>Work</h2>
          <p className="mt-4 max-w-[60ch] text-lg text-pretty text-muted-foreground">
            Over 15 years in software: a first developer job in 2008, nearly
            seven years at Discourse, and Vinkas.
          </p>
          <div className="mt-10 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <Card className="justify-between [--card-spacing:--spacing(7)]">
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-3 text-3xl font-semibold">
                  Vinkas
                  <Badge variant="secondary">Founder</Badge>
                </CardTitle>
                <CardDescription className="max-w-[52ch] text-base">
                  An AI platform for businesses. It generates images, video and
                  audio, and runs agentic bots that schedule tasks and automate
                  workflows.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <a
                  href="https://vinkas.com"
                  className={cn(buttonVariants({ size: "lg" }), "h-10 px-4 text-base")}
                >
                  Visit vinkas.com
                  <ArrowUpRightIcon data-icon="inline-end" />
                </a>
              </CardFooter>
            </Card>
            <Card className="[--card-spacing:--spacing(7)]">
              <CardHeader>
                <CardTitle className="text-3xl font-semibold">Discourse</CardTitle>
                <CardDescription className="text-base">
                  Part of the team from October 2017 to August 2024.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-base">
                Discourse makes open source software for online communities.{" "}
                <a
                  href="https://discourse.org"
                  className="font-medium text-primary underline underline-offset-4"
                >
                  discourse.org
                </a>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="timeline" className="scroll-mt-0 bg-muted">
          <div
            className={cn(
              container,
              "grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr]"
            )}
          >
            <h2 className={cn(heading, "lg:sticky lg:top-12 lg:self-start")}>
              Timeline
            </h2>
            <ol className="timeline">
              {timeline.map((item) => (
                <li
                  key={item.year}
                  className="relative grid gap-x-8 gap-y-1 pb-10 pl-8 last:pb-0 sm:grid-cols-[4.5rem_1fr]"
                >
                  <span className="text-xl leading-7 font-semibold text-primary tabular-nums">
                    {item.year}
                  </span>
                  <div>
                    <h3 className="text-xl leading-7 font-semibold">{item.title}</h3>
                    <p className="mt-1 text-muted-foreground">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="contact"
          className={cn(
            container,
            "grid scroll-mt-0 gap-12 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr]"
          )}
        >
          <div>
            <h2 className={heading}>Contact</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Email me, or find me on any of these.
            </p>
            <a
              href={`mailto:${site.email}`}
              className="mt-2 inline-block text-lg font-medium text-primary underline underline-offset-4"
            >
              {site.email}
            </a>
          </div>
          <ul className="grid sm:grid-cols-2 sm:gap-x-10">
            {profiles.map((profile) => (
              <li key={profile.name}>
                <a
                  href={profile.href}
                  className="group flex items-center justify-between gap-4 py-4"
                >
                  <span className="text-lg font-semibold">{profile.name}</span>
                  <span className="flex items-center gap-2 text-muted-foreground transition-colors group-hover:text-primary">
                    {profile.handle}
                    <ArrowUpRightIcon className="size-4" aria-hidden />
                  </span>
                </a>
                <Separator />
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer
        className={cn(
          container,
          "flex flex-wrap justify-between gap-x-8 gap-y-2 pb-10 text-muted-foreground"
        )}
      >
        <p>© 2026 {site.name}</p>
        <a
          href="https://vinothkannan.com"
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          Main site: vinothkannan.com
        </a>
      </footer>
    </>
  )
}
