import type { Metadata } from "next"
import { PageShell } from "@/components/page-shell"
import { EventForm } from "./_components/event-form"

export const metadata: Metadata = { title: "イベント登壇・イベントPR申請" }

export default function Page() {
  return (
    <PageShell title="イベント登壇・イベントPR申請" description="登壇を希望するイベント・日程を選択してください。">
      <EventForm />
    </PageShell>
  )
}
