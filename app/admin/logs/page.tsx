import type { Metadata } from "next"
import { LogList } from "@/components/admin/log-list"

export const metadata: Metadata = { title: "対応履歴" }

export default function Page() {
  return <LogList />
}
