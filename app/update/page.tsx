import type { Metadata } from "next"
import { PageShell } from "@/components/page-shell"
import { UpdateForm } from "./_components/update-form"

export const metadata: Metadata = { title: "パートナー情報修正" }

export default function Page() {
  return (
    <PageShell title="パートナー情報修正" description="修正・更新が必要な項目にチェックを入れて、新しい内容をご入力ください。">
      <UpdateForm />
    </PageShell>
  )
}
