"use client"

import { useState } from "react"
import { ExternalLink, FileText, Loader2, RotateCcw, Wand2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { buildAnnouncement, xLength, type AnnounceSection } from "@/lib/admin/announcement"
import { formatShort, type Partner } from "@/lib/admin/model"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { useFormResponses } from "./form-responses"
import { CopyButton, Panel, inputClass } from "./ui"

/** 団体の詳細：パートナー申請の回答から「パートナー締結に関する確認」と投稿文の下書きを作る */
export function AnnouncementPanel({ p }: { p: Partner }) {
  const { run, saving } = useAdmin()
  const { byPartner } = useFormResponses()
  const applications = (byPartner.get(p.name) ?? []).filter((r) => r.form === "join")
  const [pick, setPick] = useState(0)
  const [signDate, setSignDate] = useState(p.signDate || p.appliedAt)
  const [publishDate, setPublishDate] = useState(p.plannedPublish)
  const [sections, setSections] = useState<AnnounceSection[] | null>(null)
  const [docUrl, setDocUrl] = useState("")
  const savedDoc = String(p.progress["確認文書"] || "")
  const application = applications[pick]

  const build = () => {
    if (sections && !confirm("いまの下書き（直した内容を含む）を作り直しますか？")) return
    setSections(buildAnnouncement({ name: p.name, fields: application?.fields ?? {}, signDate, publishDate }))
    setDocUrl("")
  }

  const createDoc = async () => {
    if (!sections) return
    try {
      const [res] = (await run({
        action: "createConfirmDoc",
        name: p.name,
        title: `パートナー締結に関する確認（${p.name}）`,
        blocks: sections.map((s) => ({ heading: s.heading, text: s.text })),
      })) as { url?: string }[]
      if (res?.url) setDocUrl(res.url)
    } catch {
      // 通知に出る
    }
  }

  return (
    <Panel
      title={<><FileText className="w-4 h-4 text-primary" /> 締結の確認・投稿文</>}
      aside={
        (docUrl || savedDoc) && (
          <a href={docUrl || savedDoc} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
            作成したドキュメント <ExternalLink className="w-3 h-3" />
          </a>
        )
      }
    >
      <p className="text-sm text-muted-foreground mb-4">
        パートナー申請の回答から、締結日・公表日の連絡と各アカウントの投稿文の下書きを作ります。決まった文に差し込むだけなので、言い換えや要約は下で直してください。
      </p>

      <div className="flex flex-wrap items-end gap-3">
        {applications.length > 1 && (
          <label className="text-sm space-y-1">
            <span className="block text-xs text-muted-foreground">使う申請</span>
            <select className={cn(inputClass, "w-48")} value={pick} onChange={(e) => setPick(Number(e.target.value))}>
              {applications.map((r, i) => (
                <option key={`${r.timestamp}-${i}`} value={i}>
                  {r.timestamp}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="text-sm space-y-1">
          <span className="block text-xs text-muted-foreground">締結日</span>
          <input type="date" className={cn(inputClass, "w-44")} value={signDate} onChange={(e) => setSignDate(e.target.value)} />
        </label>
        <label className="text-sm space-y-1">
          <span className="block text-xs text-muted-foreground">公表日</span>
          <input type="date" className={cn(inputClass, "w-44")} value={publishDate} onChange={(e) => setPublishDate(e.target.value)} />
        </label>
        <Button onClick={build}>
          {sections ? <RotateCcw className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
          {sections ? "作り直す" : "下書きを作る"}
        </Button>
      </div>
      {!application && (
        <p className="text-xs text-cream mt-2">この団体のパートナー申請の回答が見つからないため、団体名以外は空欄で作ります。</p>
      )}
      {application && (
        <p className="text-xs text-muted-foreground mt-2">申請（{formatShort(application.timestamp)}）の回答を使います。</p>
      )}

      {sections && (
        <div className="mt-5 space-y-4">
          {sections.map((s, i) => (
            <SectionEditor
              key={s.id}
              section={s}
              onChange={(text) => setSections((list) => list && list.map((x, j) => (j === i ? { ...x, text } : x)))}
            />
          ))}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button onClick={createDoc} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              Google ドキュメントを作成
            </Button>
            <CopyButton text={sections.map((s) => `${s.heading}\n${s.text}`).join("\n\n\n")} label="すべてコピー" />
            {docUrl && (
              <a href={docUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
                ドキュメントを開く <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            ドキュメントには画像（パートナー締結紹介画像①②）は入りません。作成後にドキュメント上で貼り付けてください。
          </p>
        </div>
      )}
    </Panel>
  )
}

function SectionEditor({ section, onChange }: { section: AnnounceSection; onChange: (text: string) => void }) {
  const length = section.limit ? xLength(section.text) : section.text.length
  const over = section.limit && length > section.limit
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-bold">{section.heading}</h3>
        <span className={cn("text-xs tabular-nums", over ? "text-destructive font-bold" : "text-muted-foreground")}>
          {length}
          {section.limit ? ` / ${section.limit}字` : "字"}
        </span>
        <span className="ml-auto">
          <CopyButton text={section.text} />
        </span>
      </div>
      <textarea
        className={cn(inputClass, "h-auto min-h-24 py-2 font-[inherit] leading-relaxed resize-y")}
        rows={Math.min(24, Math.max(4, section.text.split("\n").length + 1))}
        value={section.text}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
