"use client"

import { useState } from "react"
import { ExternalLink, FileText, FolderOpen, ImageIcon, Loader2, RotateCcw, Wand2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { buildAnnouncement, xLength, type AnnounceSection } from "@/lib/admin/announcement"
import { formatShort, type Partner } from "@/lib/admin/model"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { useFormResponses } from "./form-responses"
import { CopyButton, Panel, inputClass } from "./ui"

/** 団体の詳細：パートナー申請の回答から「パートナー締結に関する確認」と投稿文の下書きを作る */
export function AnnouncementPanel({ p }: { p: Partner }) {
  const { run, saving, data } = useAdmin()
  const { byPartner } = useFormResponses()
  const applications = (byPartner.get(p.name) ?? []).filter((r) => r.form === "join")
  const [pick, setPick] = useState(0)
  const [signDate, setSignDate] = useState(p.signDate || p.appliedAt)
  const [publishDate, setPublishDate] = useState(p.plannedPublish)
  const savedInvite = String(p.progress["Discord招待リンク"] || "")
  const [invite, setInvite] = useState(savedInvite)
  const [sections, setSections] = useState<AnnounceSection[] | null>(null)
  const [docUrl, setDocUrl] = useState("")
  const savedDoc = String(p.progress["確認文書"] || "")
  const folderUrl = String(p.progress["団体フォルダ"] || "")
  const images = [
    { label: "①", url: String(p.progress["締結画像"] || "") },
    { label: "②", url: String(p.progress["締結画像②"] || "") },
  ].filter((x) => x.url)
  const [busy, setBusy] = useState<"" | "folder" | "image">("")
  const application = applications[pick]
  const logoUrls = (application?.fields["ロゴ画像URL"] ?? "").split(/\s+/).filter((u) => /^https?:\/\//.test(u))

  /** フォルダ・画像を作る。できたもののリンクは再読み込み後の admin_進捗 から出す */
  const act = async (kind: "folder" | "image") => {
    setBusy(kind)
    try {
      await run(kind === "folder" ? { action: "ensurePartnerFolder", name: p.name } : { action: "makeAnnounceImage", name: p.name, logoUrls })
    } catch {
      // 通知に出る
    } finally {
      setBusy("")
    }
  }

  const build = () => {
    if (sections && !confirm("いまの下書き（直した内容を含む）を作り直しますか？")) return
    setSections(buildAnnouncement({ name: p.name, fields: application?.fields ?? {}, signDate, publishDate, discordInvite: invite, noteUrl: String(p.progress["note記事"] || ""), text: data?.announceText }))
    setDocUrl("")
    // 招待リンクは団体ごとに違うので、入れたら次回のために保存しておく
    if (invite.trim() && invite.trim() !== savedInvite) {
      run({ action: "setProgress", name: p.name, fields: { Discord招待リンク: invite.trim() }, label: "Discord招待リンクを記録" }).catch(() => {})
    }
  }

  const createDoc = async () => {
    if (!sections) return
    try {
      const [res] = (await run({
        action: "createConfirmDoc",
        name: p.name,
        title: `【${p.name}】パートナー締結の各種投稿の確認`,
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

      <div className="flex flex-wrap items-center gap-2 mb-4 pb-4 border-b border-border/60">
        {folderUrl ? (
          <Button asChild variant="outline" size="sm">
            <a href={folderUrl} target="_blank" rel="noopener noreferrer">
              <FolderOpen className="w-4 h-4" /> 団体フォルダを開く
            </a>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled={saving} onClick={() => act("folder")}>
            {busy === "folder" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOpen className="w-4 h-4" />}
            団体フォルダを用意
          </Button>
        )}
        <Button variant="outline" size="sm" disabled={saving || logoUrls.length === 0} onClick={() => act("image")}>
          {busy === "image" ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
          {images.length ? "締結画像を作り直す" : "締結画像を作る"}
        </Button>
        {images.map((img) => (
          <a key={img.label} href={img.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
            締結画像{img.label} <ExternalLink className="w-3 h-3" />
          </a>
        ))}
        <span className="text-xs text-muted-foreground w-full">
          {logoUrls.length === 0
            ? "申請にロゴ画像URLが無いため、締結画像は作れません。"
            : "雛形のスライドに申請のロゴを差し込み、締結画像①（X・HP・note 用）と②（Instagram 用）を団体フォルダに PNG で保存します（スライドも残るので手直しできます）。"}
        </span>
      </div>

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
        <label className="text-sm space-y-1 flex-1 min-w-56">
          <span className="block text-xs text-muted-foreground">この団体経由の Discord 招待リンク</span>
          <input className={inputClass} placeholder="https://discord.gg/…" value={invite} onChange={(e) => setInvite(e.target.value)} />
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
            ドキュメントは団体フォルダに作ります。締結画像を先に作っておくと、ドキュメントの最後に画像①②が入ります。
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
