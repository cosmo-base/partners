import type { Metadata } from "next"
import { PageShell } from "@/components/page-shell"
import { SurveyForm } from "./_components/survey-form"

export const metadata: Metadata = { title: "アンケート確認・市場調査内容確認依頼" }

export default function Page() {
  return (
    <PageShell
      title="アンケート確認・市場調査内容確認依頼"
      description="Cosmo Base参加者を対象に実施予定のアンケートや市場調査について、内容確認のご依頼はこちらから送信してください。"
    >
      <SurveyForm />
    </PageShell>
  )
}
