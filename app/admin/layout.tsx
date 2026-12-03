import type { Metadata } from "next"
import type { ReactNode } from "react"
import { AdminProvider } from "@/components/admin/admin-provider"
import { AdminShell } from "@/components/admin/admin-shell"

export const metadata: Metadata = {
  title: { template: "%s | Cosmo Base パートナー管理", default: "Cosmo Base パートナー管理" },
  robots: { index: false, follow: false, nocache: true },
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  )
}
