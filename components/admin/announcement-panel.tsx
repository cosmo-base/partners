"use client"

import { useState } from "react"
import { ChevronDown, Download, ExternalLink, FileText, FolderOpen, ImageIcon, Loader2, RotateCcw, Wand2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ANNOUNCE_HEADINGS, ANNOUNCE_TONES, NOTE_PLACEHOLDER, buildAnnouncement, inviteCode, sectionsFromDoc, xLength, type AnnounceSection, type AnnounceTone } from "@/lib/admin/announcement"
import { fetchConfirmDoc } from "@/lib/admin/api"
import { formatShort, type Partner } from "@/lib/admin/model"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { useFormResponses } from "./form-responses"
import { CopyButton, Panel, inputClass } from "./ui"

/** 団体の詳細：パートナー申請の回答から「パートナー締結に関する確認」と投稿文の下書きを作る */
export function AnnouncementPanel({ p }: { p: Partner }) {
  const { run, saving, data, partners, setNotice } = useAdmin()
  const { byPartner } = useFormResponses()
  const applications = (byPartner.get(p.name) ?? []).filter((r) => r.form === "join")
  const [pick, setPick] = useState(0)
  const [signDate, setSignDate] = useState(p.signDate || p.appliedAt)
  const [publishDate, setPublishDate] = useState(p.plannedPublish)
  const savedInvite = String(p.progress["Discord招待リンク"] || "")
  const [invite, setInvite] = useState(savedInvite)
  const [tone, setTone] = useState<AnnounceTone>("formal")
  // ほかの団体で記録済みの招待リンクと同じなら警告する（団体ごとに別のリンクを作る）
  const inviteTakenBy = invite.trim()
    ? partners.find((o) => o.name !== p.name && String(o.progress["Discord招待リンク"] || "").trim() && inviteCode(String(o.progress["Discord招待リンク"])) === inviteCode(invite))?.name
    : undefined
  const [sections, setSections] = useState<AnnounceSection[] | null>(null)
  const [docUrl, setDocUrl] = useState("")
  const savedDoc = String(p.progress["確認文書"] || "")
  // 確認文書から取り込んだ下書きか（正本はドキュメント。ここからは作り直さない）
  const [fromDoc, setFromDoc] = useState(false)
  const [importing, setImporting] = useState(false)
  // 用意した直後は結果の URL を使う（一覧の読み直しを待たずにボタンを切り替える）
  const [madeFolder, setMadeFolder] = useState("")
  const folderUrl = String(p.progress["団体フォルダ"] || "") || madeFolder
  const images = [
    { label: "①" as const, url: String(p.progress["締結画像"] || "") },
    { label: "②" as const, url: String(p.progress["締結画像②"] || "") },
  ]
  const [busy, setBusy] = useState<"" | "folder" | "①" | "②">("")
  const application = applications[pick]
  const logoUrls = (application?.fields["ロゴ画像URL"] ?? "").split(/\s+/).filter((u) => /^https?:\/\//.test(u))

  /** フォルダ・画像を作る。できたもののリンクは再読み込み後の admin_進捗 から出す */
  // 画像は①②を1枚ずつ作る（両方を1回で作ると GAS の時間制限を超えることがある）
  const act = async (kind: "folder" | "①" | "②") => {
    setBusy(kind)
    try {
      const [res] = (await run(
        kind === "folder" ? { action: "ensurePartnerFolder", name: p.name, logoUrls } : { action: "makeAnnounceImage", name: p.name, logoUrls, which: kind },
      )) as { url?: string; logoErrors?: string[] }[]
      if (kind === "folder" && res?.url) setMadeFolder(res.url)
      if (res?.logoErrors?.length) alert(`ロゴを保存できませんでした：\n${res.logoErrors.join("\n")}`)
    } catch {
      // 通知に出る
    } finally {
      setBusy("")
    }
  }

  /** 在庫から未使用のリンクを1本取り、この団体に割り当てる */
  const assignInvite = async () => {
    if (savedInvite || invite.trim()) return
    try {
      const [res] = (await run({ action: "assignInvite", name: p.name })) as { link: string }[]
      if (res?.link) setInvite(res.link)
    } catch {
      // 通知に出る
    }
  }

  const build = () => {
    if (inviteTakenBy && !confirm(`この招待リンクは「${inviteTakenBy}」で使っています。団体ごとに別のリンクを作ってください。\nこのまま下書きを作りますか？`)) return
    if (sections && !confirm("いまの下書き（直した内容を含む）を作り直しますか？")) return
    setSections(buildAnnouncement({ name: application?.name || p.name, fields: application?.fields ?? {}, signDate, publishDate, discordInvite: invite, noteUrl: String(p.progress["note記事"] || ""), text: data?.announceText, tone }))
    setFromDoc(false)
    setDocUrl("")
    // 招待リンクは団体ごとに違うので、入れたら次回のために保存しておく
    if (invite.trim() && invite.trim() !== savedInvite && !inviteTakenBy) {
      run({ action: "setProgress", name: p.name, fields: { Discord招待リンク: invite.trim() }, label: "Discord招待リンクを記録" }).catch(() => {})
    }
  }

  /** 確認文書（先方の修正を入れたもの）の文章を読み取って、下の欄に出す */
  const importDoc = async () => {
    if (sections && !confirm("いま下に出ている文章を、ドキュメントの文章に置き換えますか？")) return
    setImporting(true)
    try {
      const { blocks } = await fetchConfirmDoc(p.name, ANNOUNCE_HEADINGS)
      if (!blocks.length) throw new Error("文章が見つかりません")
      setSections(sectionsFromDoc(blocks, String(p.progress["note記事"] || "")))
      setFromDoc(true)
    } catch (e) {
      setNotice({ kind: "error", text: `ドキュメントを取り込めませんでした：${e instanceof Error ? e.message : String(e)}` })
    } finally {
      setImporting(false)
    }
  }
  const missingHeadings = fromDoc && sections ? ANNOUNCE_HEADINGS.filter((h) => !sections.some((s) => s.heading.replace(/\s/g, "") === h.replace(/\s/g, ""))) : []

  const createDoc = async () => {
    if (!sections) return
    try {
      const [res] = (await run({
        action: "createConfirmDoc",
        name: p.name,
        title: `【${application?.name || p.name}】パートナー締結の各種投稿の確認`,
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
        {images.map((img) => (
          <span key={img.label} className="inline-flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={saving || logoUrls.length === 0} onClick={() => act(img.label)}>
              {busy === img.label ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
              {img.url ? `締結画像${img.label}を作り直す` : `締結画像${img.label}を作る`}
            </Button>
            {img.url && (
              <a href={img.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
                締結画像{img.label} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </span>
        ))}
        <span className="text-xs text-muted-foreground w-full">
          {logoUrls.length === 0
            ? "申請にロゴ画像URLが無いため、締結画像は作れません。"
            : `${folderUrl ? "" : "「団体フォルダを用意」で、フォルダを作り（すでにあればそれを使い）、申請のロゴをダウンロードして保存します。"}締結画像は、雛形のスライドに申請のロゴを差し込み、①（X・HP・note 用）と②（Instagram 用）を団体フォルダに PNG で保存します（スライドも残るので手直しできます）。`}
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
        <label className="text-sm space-y-1">
          <span className="block text-xs text-muted-foreground">あいさつ</span>
          <select className={cn(inputClass, "w-56")} value={tone} onChange={(e) => setTone(e.target.value as AnnounceTone)}>
            {ANNOUNCE_TONES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm space-y-1 flex-1 min-w-56">
          <span className="block text-xs text-muted-foreground">この団体経由の Discord 招待リンク</span>
          <input className={cn(inputClass, inviteTakenBy && "border-destructive")} placeholder="https://discord.gg/…" value={invite} onChange={(e) => setInvite(e.target.value)} />
          {data?.inviteStock !== undefined && (
            <span className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" disabled={saving || !data.inviteStock?.unused || !!(savedInvite || invite.trim())} title={savedInvite || invite.trim() ? "この団体は招待リンクが割り当て済みです" : undefined} onClick={assignInvite}>
                未使用のリンクを割り当てる
              </Button>
              <span className={cn("text-xs", data.inviteStock && data.inviteStock.unused <= data.inviteStock.low ? "text-destructive font-bold" : "text-muted-foreground")}>
                {data.inviteStock ? `在庫 残り${data.inviteStock.unused}本` : "在庫なし（「設定」から追加）"}
              </span>
            </span>
          )}
          {inviteTakenBy && <span className="block text-xs text-destructive">「{inviteTakenBy}」と同じリンクです。団体ごとに別のリンクを作ってください。</span>}
        </label>
        <Button onClick={build}>
          {sections ? <RotateCcw className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
          {sections ? "作り直す" : "下書きを作る"}
        </Button>
        {(docUrl || savedDoc) && (
          <Button variant="outline" onClick={importDoc} disabled={importing || saving}>
            {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            ドキュメントから取り込む
          </Button>
        )}
      </div>
      {(docUrl || savedDoc) && (
        <p className="text-xs text-muted-foreground mt-2">
          先方の修正はドキュメントに入れ、「ドキュメントから取り込む」で投稿文をコピーしてください（ドキュメントの見出しは消さずに残してください）。
        </p>
      )}
      {!application && (
        <p className="text-xs text-cream mt-2">この団体のパートナー申請の回答が見つからないため、団体名以外は空欄で作ります。</p>
      )}
      {application && (
        <p className="text-xs text-muted-foreground mt-2">申請（{formatShort(application.timestamp)}）の回答を使います。</p>
      )}

      {sections && (
        <div className="mt-5 space-y-4">
          {fromDoc && (
            <div className="text-xs space-y-1">
              <p className="text-primary">ドキュメントから取り込んだ文章です。ここで直してもドキュメントは変わりません。</p>
              {missingHeadings.length > 0 && <p className="text-cream">ドキュメントに次の見出しがありません（前の項目に混ざっていないか確かめてください）：{missingHeadings.join("、")}</p>}
              {sections.some((s) => s.text.includes(NOTE_PLACEHOLDER)) && <p className="text-cream">「{NOTE_PLACEHOLDER}」が残っています。下の「公表の作業」で note の URL を記録してから取り込み直すと、URL が入ります。</p>}
            </div>
          )}
          {sections.map((s, i) => (
            <SectionEditor
              key={s.id}
              section={s}
              onChange={(text) => setSections((list) => list && list.map((x, j) => (j === i ? { ...x, text } : x)))}
            />
          ))}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!fromDoc && (
              <Button onClick={createDoc} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                Google ドキュメントを作成
              </Button>
            )}
            <CopyButton text={sections.map((s) => `${s.heading}\n${s.text}`).join("\n\n\n")} label="すべてコピー" />
            {docUrl && (
              <a href={docUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
                ドキュメントを開く <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          {!fromDoc && (
            <p className="text-xs text-muted-foreground">
              ドキュメントは団体フォルダに作ります。締結画像を先に作っておくと、ドキュメントの最後に画像①②が入ります。
            </p>
          )}
        </div>
      )}
    </Panel>
  )
}

/** 下書きの1項目。見出しを押すと折りたためる */
function SectionEditor({ section, onChange }: { section: AnnounceSection; onChange: (text: string) => void }) {
  const [open, setOpen] = useState(true)
  const length = section.limit ? xLength(section.text) : section.text.length
  const over = section.limit && length > section.limit
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex items-center gap-1 text-left hover:text-primary">
          <ChevronDown className={cn("w-4 h-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <h3 className="text-sm font-bold">{section.heading}</h3>
        </button>
        <span className={cn("text-xs tabular-nums", over ? "text-destructive font-bold" : "text-muted-foreground")}>
          {length}
          {section.limit ? ` / ${section.limit}字` : "字"}
        </span>
        <span className="ml-auto">
          <CopyButton text={section.text} />
        </span>
      </div>
      {open && (
        <textarea
          className={cn(inputClass, "h-auto min-h-24 py-2 font-[inherit] leading-relaxed resize-y")}
          rows={Math.min(24, Math.max(4, section.text.split("\n").length + 1))}
          value={section.text}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  )
}
