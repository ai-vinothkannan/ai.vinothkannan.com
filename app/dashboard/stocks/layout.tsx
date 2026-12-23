import { SectionNav } from "@/components/dashboard/section-nav"

const links = [
  { href: "/dashboard/stocks/trades", label: "India · Groww" },
  { href: "/dashboard/stocks/vested", label: "US · Vested" },
]

export default function StocksLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SectionNav label="Stock markets" links={links} />
      {children}
    </>
  )
}
