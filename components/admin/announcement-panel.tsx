"use client"

import { useState, type ReactNode } from "react"
import { Check, ChevronDown, Download, ExternalLink, FileDown, FileText, FolderOpen, ImageIcon, Loader2, RotateCcw, Save, Wand2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ANNOUNCE_HEADINGS, ANNOUNCE_TONES, DISCORD_HEADING, NOTE_PLACEHOLDER, buildAnnouncement, guessNewsUrl, inviteCode, sectionsFromDoc, xLength, type AnnounceSection, type AnnounceTone } from "@/lib/admin/announcement"
import { fetchConfirmDoc } from "@/lib/admin/api"
import { formatShort, type Partner } from "@/lib/admin/model"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { useFormResponses } from "./form-responses"
import { JumpTo } from "./sections"
import { CopyButton, Panel, Tag, inputClass } from "./ui"

/** 団体の詳細：パートナー申請の回答から「パートナー締結に関する確認」と投稿文の下書きを作る */
export function AnnouncementPanel({ p }: { p: Partner }) {
  const { run, saving, data, partners, setNotice } = useAdmin()
  const { byPartner } = useFormResponses()
  const applications = (byPartner.get(p.name) ?? []).filter((r) => r.form === "join")
  const [pick, setPick] = useState(0)
  // ここで変えるまでは、記録してある日付（「日付・進捗の記録」で直したらそれ）を使う
  const [signDateEdit, setSignDate] = useState<string | null>(null)
  const [publishDateEdit, setPublishDate] = useState<string | null>(null)
  const signDate = signDateEdit ?? (p.signDate || p.appliedAt)
  const publishDate = publishDateEdit ?? p.plannedPublish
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
  const hasDoc = !!(docUrl || savedDoc)
  // 確認文書から読み込んだときの文章。raw は書き戻すときに、ドキュメントが変わっていないか確かめるのに使う
  const [loaded, setLoaded] = useState<{ raw: DocBlock[]; shown: AnnounceSection[] } | null>(null)
  const changes = loaded && sections
    ? sections.flatMap((s, index) => (tidyText(s.text) === tidyText(loaded.shown[index].text) ? [] : [{ index, heading: s.heading, before: loaded.raw[index].text, text: s.text }]))
    : []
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
  const official = application?.name || p.name
  // CB HP のニュースの URL（Discord の投稿に入れる）。直すまでは予想を入れておく
  const [newsUrlEdit, setNewsUrl] = useState<string | null>(null)
  const newsUrl = newsUrlEdit ?? guessNewsUrl(official, data?.partnerList?.entries.find((e) => e.name === official || e.name === p.name)?.id)
  const [discord, setDiscord] = useState<AnnounceSection | null>(null)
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

  const draft = () =>
    buildAnnouncement({ name: application?.name || p.name, fields: application?.fields ?? {}, signDate, publishDate, discordInvite: invite, noteUrl: String(p.progress["note記事"] || ""), text: data?.announceText, tone, newsUrl })

  const build = () => {
    if (inviteTakenBy && !confirm(`この招待リンクは「${inviteTakenBy}」で使っています。団体ごとに別のリンクを作ってください。\nこのまま下書きを作りますか？`)) return
    if (sections && !confirm("いまの下書き（直した内容を含む）を作り直しますか？")) return
    setSections(draft())
    setDiscord(null)
    setLoaded(null)
    setDocUrl("")
    // 招待リンクは団体ごとに違うので、入れたら次回のために保存しておく
    if (invite.trim() && invite.trim() !== savedInvite && !inviteTakenBy) {
      run({ action: "setProgress", name: p.name, fields: { Discord招待リンク: invite.trim() }, label: "Discord招待リンクを記録" }).catch(() => {})
    }
  }

  const showDoc = (blocks: DocBlock[]) => {
    // Discord の投稿文が入っていないドキュメント（項目を足す前に作ったもの）では、申請の回答から作ってコピー用に出す
    setDiscord((now) => (blocks.some((b) => sameHeading(b.heading, DISCORD_HEADING)) ? null : (now ?? draft().find((s) => s.heading === DISCORD_HEADING) ?? null)))
    const shown = sectionsFromDoc(blocks, String(p.progress["note記事"] || ""))
    setLoaded({ raw: blocks, shown })
    setSections(shown)
  }

  /** 確認文書の文章を読み込んで、下の欄に出す */
  const confirmImport = () => {
    if (loaded ? changes.length > 0 && !confirm("まだドキュメントに保存していない変更があります。読み込み直すと消えます。よろしいですか？") : sections && !confirm("いまの下書きを、ドキュメントの文章に置き換えますか？")) return
    void importDoc()
  }
  const importDoc = async () => {
    setImporting(true)
    try {
      const { blocks } = await fetchConfirmDoc(p.name, ANNOUNCE_HEADINGS)
      if (!blocks.length) throw new Error("文章が見つかりません")
      showDoc(blocks)
    } catch (e) {
      setNotice({ kind: "error", text: `ドキュメントを読み込めませんでした：${e instanceof Error ? e.message : String(e)}` })
    } finally {
      setImporting(false)
    }
  }

  /** 画面で直した文章を、同じドキュメントに書き戻す（変えた項目だけ） */
  const saveDoc = async () => {
    if (!changes.length) return
    try {
      const [res] = (await run({ action: "updateConfirmDoc", name: p.name, headings: ANNOUNCE_HEADINGS, changes })) as { blocks: DocBlock[] }[]
      showDoc(res.blocks)
      setNotice({ kind: "ok", text: "ドキュメントに保存しました" })
    } catch {
      // 通知に出る（直した文章は画面に残す）
    }
  }
  const missingHeadings = loaded ? ANNOUNCE_HEADINGS.filter((h) => h !== DISCORD_HEADING && !loaded.raw.some((s) => sameHeading(s.heading, h))) : []

  const createDoc = async () => {
    if (!sections) return
    if (hasDoc && !confirm("この団体のドキュメントはすでにあります。新しく作ると、これからは新しい方を使います（前のドキュメントは団体フォルダに残ります）。\n新しく作りますか？")) return
    try {
      const [res] = (await run({
        action: "createConfirmDoc",
        name: p.name,
        title: `【${application?.name || p.name}】パートナー締結の各種投稿の確認`,
        blocks: sections.map((s) => ({ heading: s.heading, text: s.text })),
      })) as { url?: string }[]
      if (res?.url) {
        setDocUrl(res.url)
        // このあとはドキュメントの文章を直すので、読み込んだ状態にする
        setSections(null)
        await importDoc()
      }
    } catch {
      // 通知に出る
    }
  }

  const url = docUrl || savedDoc
  const pdfUrl = pdfUrlOf(url)
  const draftForm = (
    <>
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
        <label className="text-sm space-y-1 w-full">
          <span className="block text-xs text-muted-foreground">CB HP のニュースの URL（Discord の投稿に入ります。団体名からの予想なので、違うときは直してください）</span>
          <input className={inputClass} placeholder="https://cosmobase.fsif.jp/news/…" value={newsUrl} onChange={(e) => setNewsUrl(e.target.value)} />
        </label>
        <Button onClick={build}>
          {sections && !loaded ? <RotateCcw className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
          {sections && !loaded ? "作り直す" : "下書きを作る"}
        </Button>
      </div>
      {!application && (
        <p className="text-xs text-cream mt-2">この団体のパートナー申請の回答が見つからないため、団体名以外は空欄で作ります。</p>
      )}
      {application && (
        <p className="text-xs text-muted-foreground mt-2">申請（{formatShort(application.timestamp)}）の回答を使います。</p>
      )}
    </>
  )

  return (
    <Panel
      section="announce"
      title={<><FileText className="w-4 h-4 text-primary" /> 締結の確認・投稿文</>}
      aside={changes.length > 0 ? <Tag tone="cream">未保存</Tag> : hasDoc && <Tag tone="sky">ドキュメントあり</Tag>}
    >
      <div className="space-y-4">
        <StepBox n={1} title="フォルダと画像を用意する" done={!!folderUrl && images.every((i) => i.url)}>
          <div className="flex flex-wrap items-center gap-2">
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
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {logoUrls.length === 0
              ? "申請にロゴ画像URLが無いため、締結画像は作れません。"
              : `${folderUrl ? "" : "「団体フォルダを用意」を押すと、フォルダを作り、申請のロゴを保存します。"}締結画像は申請のロゴを使って作ります。①は X・HP・note 用、②は Instagram 用です。`}
          </p>
        </StepBox>

        <StepBox n={2} title="下書きを作る" done={hasDoc}>
          {hasDoc ? (
            <details>
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">作成済みです。申請の回答から最初から作り直すときだけ開く</summary>
              <div className="mt-3">{draftForm}</div>
            </details>
          ) : (
            draftForm
          )}
        </StepBox>

        <StepBox n={3} title="文章を確認して直す">
          {hasDoc && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant={loaded ? "outline" : "default"} size="sm" onClick={confirmImport} disabled={importing || saving}>
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {loaded ? "ドキュメントを読み込み直す" : "ドキュメントを読み込む"}
              </Button>
              <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
                作成したドキュメント <ExternalLink className="w-3 h-3" />
              </a>
              {!loaded && <p className="text-xs text-muted-foreground w-full">先方から修正依頼が来たときや、投稿文をコピーしたいときは、ここから読み込みます。</p>}
            </div>
          )}
          {!hasDoc && !sections && <p className="text-sm text-muted-foreground">下書きを作ると、ここに文章が出ます。</p>}

          {sections && (
            <div className={cn("space-y-4", hasDoc && "mt-4")}>
              {loaded ? (
                <div className="text-xs space-y-1">
                  <p className="text-primary">直したら「ドキュメントに保存」を押してください。変えたところだけ、同じドキュメントに書き込みます。</p>
                  {missingHeadings.length > 0 && <p className="text-cream">ドキュメントに次の見出しがありません（前の項目に混ざっていないか確かめてください）：{missingHeadings.join("、")}</p>}
                  {sections.some((s) => s.text.includes(NOTE_PLACEHOLDER)) && <p className="text-cream">「{NOTE_PLACEHOLDER}」が残っています。note の記事を公開したら「公表の作業」で URL を記録し、読み込み直すと URL が入ります。</p>}
                </div>
              ) : (
                <p className="text-xs text-cream">この下書きはまだ保存していません。直し終わったら、下の「Google ドキュメントを作成」を押してください。</p>
              )}
              {sections.map((s, i) => (
                <SectionEditor
                  key={s.id}
                  section={s}
                  changed={changes.some((c) => c.index === i)}
                  onChange={(text) => setSections((list) => list && list.map((x, j) => (j === i ? { ...x, text } : x)))}
                />
              ))}
              {loaded && discord && (
                <div className="space-y-1">
                  <SectionEditor section={discord} changed={false} onChange={(text) => setDiscord({ ...discord, text })} />
                  <p className="text-xs text-cream">この項目はドキュメントに入っていないので、申請の回答から作りました。コピー用で、ここで直しても保存されません。リンクが合っているか確かめてください。</p>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {loaded ? (
                  <Button onClick={saveDoc} disabled={saving || importing || !changes.length}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {changes.length ? `ドキュメントに保存（${changes.length}項目）` : "ドキュメントに保存"}
                  </Button>
                ) : (
                  <Button onClick={createDoc} disabled={saving}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                    Google ドキュメントを作成
                  </Button>
                )}
                <CopyButton text={[...sections, ...(loaded && discord ? [discord] : [])].map((s) => `${s.heading}\n${s.text}`).join("\n\n\n")} label="すべてコピー" />
              </div>
              {!loaded && images.some((i) => !i.url) && <p className="text-xs text-muted-foreground">先に締結画像を作っておくと、ドキュメントの最後に画像①②が入ります。</p>}
            </div>
          )}
        </StepBox>

        <StepBox n={4} title="PDF にして先方に送る" done={!!p.progress.原稿送付日}>
          {hasDoc ? (
            <div className="flex flex-wrap items-center gap-2">
              {pdfUrl && changes.length === 0 && (
                <Button asChild variant="outline" size="sm">
                  <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                    <FileDown className="w-4 h-4" /> PDF をダウンロード
                  </a>
                </Button>
              )}
              {changes.length > 0 && <p className="text-xs text-cream">先に「ドキュメントに保存」を押してください（保存していない変更は PDF に入りません）。</p>}
              <JumpTo to="mails">メールの文面を開く</JumpTo>
              <p className="text-xs text-muted-foreground w-full">PDF をメールに添付して送ります。</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Google ドキュメントを作ると、ここから PDF を出せます。</p>
          )}
        </StepBox>
      </div>
    </Panel>
  )
}

const sameHeading = (a: string, b: string) => a.replace(/\s/g, "") === b.replace(/\s/g, "")

type DocBlock = { heading: string; text: string }

/** 前後の空行・行末の改行の違いは、変更とみなさない */
const tidyText = (t: string) => t.replace(/\r\n?/g, "\n").replace(/^(?:[^\S\n]*\n)+/, "").replace(/\s+$/, "")

/** ドキュメントの URL（/d/ID・?id=ID）→ PDF で書き出す URL */
function pdfUrlOf(url: string) {
  const id = url.match(/\/d\/([\w-]+)/)?.[1] ?? url.match(/[?&]id=([\w-]+)/)?.[1]
  return id ? `https://docs.google.com/document/d/${id}/export?format=pdf` : ""
}

function StepBox({ n, title, done, children }: { n: number; title: string; done?: boolean; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-secondary/30 px-4 py-3">
      <h3 className="text-sm font-bold flex items-center gap-2 mb-3">
        <span className={cn("w-5 h-5 rounded-full text-xs flex items-center justify-center shrink-0", done ? "bg-primary text-navy" : "bg-primary/15 text-primary")}>
          {done ? <Check className="w-3.5 h-3.5" /> : n}
        </span>
        {title}
        {done && <span className="text-xs font-normal text-muted-foreground">済み</span>}
      </h3>
      {children}
    </section>
  )
}

/** 下書きの1項目。見出しを押すと折りたためる */
function SectionEditor({ section, changed, onChange }: { section: AnnounceSection; changed: boolean; onChange: (text: string) => void }) {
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
        {changed && <Tag tone="cream">未保存</Tag>}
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
