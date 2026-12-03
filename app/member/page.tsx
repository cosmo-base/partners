import type { Metadata } from "next"
import { PageShell } from "@/components/page-shell"
import { MemberForm } from "./_components/member-form"

export const metadata: Metadata = { title: "メンバー申請" }

export default function Page() {
  return (
    <PageShell title="メンバー申請" description="Discordのパートナー限定チャンネルにご招待します。以下のフォームより申請をお願いします。">
      <MemberForm />
    </PageShell>
  )
}
