import { StocksNav } from "@/components/dashboard/stocks-nav"

export default function StocksLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StocksNav />
      {children}
    </>
  )
}
