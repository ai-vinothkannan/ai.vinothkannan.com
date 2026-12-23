import { SectionNav } from "@/components/dashboard/section-nav"

const links = [
  { href: "/dashboard/credit-card/spending", label: "Spending" },
  { href: "/dashboard/credit-card/payments", label: "Bill payments" },
]

export default function CreditCardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SectionNav label="Credit cards" links={links} />
      {children}
    </>
  )
}
