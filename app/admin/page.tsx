import type { Metadata } from "next"
import { Dashboard } from "@/components/admin/dashboard"

export const metadata: Metadata = { title: { absolute: "Cosmo Base パートナー管理" } }

export default function Page() {
  return <Dashboard />
}
