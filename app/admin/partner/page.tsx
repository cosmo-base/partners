import type { Metadata } from "next"
import { Suspense } from "react"
import { PartnerDetail } from "@/components/admin/partner-detail"

export const metadata: Metadata = { title: "団体の詳細" }

export default function Page() {
  // 静的書き出しのため、団体は ?name= で受け取る
  return (
    <Suspense>
      <PartnerDetail />
    </Suspense>
  )
}
