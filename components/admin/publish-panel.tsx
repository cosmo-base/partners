"use client"

import { useState, type ReactNode } from "react"
import { ExternalLink, Github, ListPlus, Loader2, Megaphone, Pencil, Save, Wand2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LINKS } from "@/lib/config"
import { fetchPartnerListRow } from "@/lib/admin/api"
import type { Partner } from "@/lib/admin/model"
import {
  ID_PATTERN, LONG_COLUMNS, COLUMN_LABELS, PARTNER_LIST_COLUMNS, PARTNER_TYPE_LABELS, PARTNER_TYPES,
  buildPartnerListRow, defaultId, defaultType, parseGitHubDone, type PartnerListColumn,
} from "@/lib/admin/publish"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { useFormResponses } from "./form-responses"
import { JumpTo } from "./sections"
import { Panel, Tag, inputClass } from "./ui"

/** 団体の詳細：公表日の作業（note・パートナー一覧・GitHub の画像・広報ツール） */
export function PublishTools({ p }: { p: Partner }) {
  const { data } = useAdmin()
  const { byPartner } = useFormResponses()
  if (!p.raw.publish && !["contract", "production", "proof", "publish", "done"].includes(p.stage)) return null
  const application = (byPartner.get(p.name) ?? []).find((r) => r.form === "join")
  const fields = application?.fields ?? {}
  // HP には申請の正式名で載せる（営業リストが略称でも）
  const official = application?.name || p.name
  const listed = data?.partnerList?.entries.find((e) => e.name === official || e.name === p.name)
  const initialId = listed?.id || defaultId(p.name)

  return (
    <Panel section="publish" title={<><Megaphone className="w-4 h-4 text-primary" /> 公表の作業</>}>
      <p className="text-sm text-muted-foreground mb-4">公表日に上から順に進めます（ホームページの一覧に note 記事の URL を載せるため、note が先です）。終わったら「公開のチェック」にチェックを入れてください。</p>
      <div className="space-y-5">
        <NoteStep p={p} />
        <PartnerListStep p={p} official={official} fields={fields} initialId={initialId} hasApplication={!!application} />
        <GitHubStep p={p} fields={fields} initialId={initialId} />
        <Step n={4} title="HP のニュースと X・Instagram・Discord で知らせる">
          <p className="text-sm text-muted-foreground mb-2 leading-relaxed">広報ツールから出します。文章は、先方が承認したドキュメントを「締結の確認・投稿文」で読み込み、項目ごとの「コピー」で使います。 <JumpTo to="announce">投稿文を開く</JumpTo></p>
          <Button asChild variant="outline" size="sm">
            <a href={LINKS.kouhou} target="_blank" rel="noopener noreferrer">
              広報ツールを開く <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </Button>
        </Step>
      </div>
    </Panel>
  )
}

function Step({ n, title, aside, children }: { n: number; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-secondary/30 px-3 py-3">
      <h3 className="text-sm font-bold flex items-center gap-2 mb-2">
        <span className="text-xs text-primary">{n}</span>
        {title}
        {aside && <span className="ml-auto font-normal">{aside}</span>}
      </h3>
      {children}
    </section>
  )
}

/* ─── 1. note ─── */

function NoteStep({ p }: { p: Partner }) {
  const { run, saving } = useAdmin()
  const saved = String(p.progress["note記事"] || "")
  const [url, setUrl] = useState(saved)
  return (
    <Step n={1} title="note に記事を公開" aside={saved ? <Tag tone="sky">記録済み</Tag> : null}>
      <p className="text-sm text-muted-foreground mb-2">note で記事を公開し、その URL を記録します。記録しておくと、ホームページの一覧と、このあと読み込む投稿文に URL が入ります。</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <a href={LINKS.note} target="_blank" rel="noopener noreferrer">
            note を開く <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </Button>
        <input className={cn(inputClass, "flex-1 min-w-56")} placeholder="https://note.com/cosmobase/n/…" value={url} onChange={(e) => setUrl(e.target.value)} />
        <Button
          size="sm"
          disabled={saving || !/^https?:\/\//.test(url.trim()) || url.trim() === saved}
          onClick={() => run({ action: "setProgress", name: p.name, fields: { note記事: url.trim() }, label: "note記事を記録" }).catch(() => {})}
        >
          <Save className="w-4 h-4" /> 記録
        </Button>
      </div>
    </Step>
  )
}

/* ─── 2. パートナー一覧 ─── */

function PartnerListStep({ p, official, fields, initialId, hasApplication }: { p: Partner; official: string; fields: Record<string, string>; initialId: string; hasApplication: boolean }) {
  const { run, saving, data } = useAdmin()
  const info = data?.partnerList
  const listed = info?.entries.find((e) => e.name === official || e.name === p.name)
  const [id, setId] = useState(initialId)
  const [type, setType] = useState(defaultType(fields))
  const [category, setCategory] = useState("")
  const [row, setRow] = useState<Record<PartnerListColumn, string> | null>(null)
  const idTaken = info?.entries.find((e) => e.id.toLowerCase() === id.trim().toLowerCase() && e.name !== official && e.name !== p.name)
  const idError = !id.trim() ? "表示用IDを入れてください" : !ID_PATTERN.test(id.trim()) ? "半角英数字・-・_・. だけにしてください（ロゴのファイル名になります）" : idTaken ? `「${idTaken.name}」が使っています` : ""
  const chosen = category.split(/[,、，]/).map((c) => c.trim()).filter(Boolean)

  const toggleCategory = (c: string) => setCategory((chosen.includes(c) ? chosen.filter((x) => x !== c) : [...chosen, c]).join(","))
  const build = () => setRow(buildPartnerListRow(official, fields, { id: id.trim(), type, category: chosen.join(","), newsLink: String(p.progress["note記事"] || "") }))
  const add = () => {
    if (!row) return
    if (!row.newsLink && !confirm("note 記事の URL が空です。このまま追加しますか？")) return
    run({ action: "addPartnerListRow", name: p.name, row }).then(() => setRow(null)).catch(() => {})
  }

  if (!info?.configured) {
    return (
      <Step n={2} title="ホームページのパートナー一覧に追加（FSIF・CB）">
        <p className="text-sm text-muted-foreground">GAS のスクリプト プロパティ PARTNER_LIST_SHEET_ID（パートナー一覧のスプレッドシート）を設定すると、ここから1行追加できます。</p>
      </Step>
    )
  }
  return (
    <Step n={2} title="ホームページのパートナー一覧に追加（FSIF・CB）" aside={listed ? <Tag tone="sky">掲載済み（{listed.id}）</Tag> : null}>
      {info.error && <p className="text-xs text-destructive mb-2">{info.error}</p>}
      {listed ? (
        <EditListedRow p={p} id={listed.id} sheet={info.sheet ?? ""} headers={info.headers} />
      ) : (
        <>
          {!hasApplication && <p className="text-xs text-cream mb-2">パートナー申請の回答が見つからないため、団体名と下で入れた項目以外は空欄になります。</p>}
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm space-y-1">
              <span className="block text-xs text-muted-foreground">表示用ID（半角英数字。例：LYNCS）</span>
              <input className={cn(inputClass, "w-40")} value={id} onChange={(e) => setId(e.target.value)} placeholder="FSIF" />
            </label>
            <label className="text-sm space-y-1">
              <span className="block text-xs text-muted-foreground">種類</span>
              <select className={cn(inputClass, "w-52")} value={type} onChange={(e) => setType(e.target.value)}>
                {PARTNER_TYPES.map((t) => (
                  <option key={t} value={t}>{PARTNER_TYPE_LABELS[t]}</option>
                ))}
              </select>
            </label>
            <label className="text-sm space-y-1 flex-1 min-w-48">
              <span className="block text-xs text-muted-foreground">分野（例：天文,工学。先方や担当者に確認して入れる）</span>
              <input className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)} />
            </label>
            <Button size="sm" variant="outline" disabled={!!idError || chosen.length === 0} onClick={build}>
              <Wand2 className="w-4 h-4" /> {row ? "作り直す" : "載せる内容を作る"}
            </Button>
          </div>
          {info.categories.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              <span className="text-xs text-muted-foreground mr-1">よく使う分野：</span>
              {info.categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCategory(c)}
                  className={cn("px-2 py-0.5 rounded text-xs", chosen.includes(c) ? "bg-ocean text-star font-bold" : "bg-secondary/60 text-muted-foreground hover:text-foreground")}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          {idError && id && <p className="text-xs text-destructive mt-1">{idError}</p>}
          {chosen.length === 0 && <p className="text-xs text-cream mt-1">分野を入れると、載せる内容を作れます。</p>}

          {row && (
            <div className="mt-4 space-y-3">
              <dl className="grid gap-x-3 gap-y-2 sm:grid-cols-[10rem_minmax(0,1fr)] text-sm">
                {PARTNER_LIST_COLUMNS.map((c) => (
                  <div key={c} className="contents">
                    <dt className="text-xs text-muted-foreground sm:pt-2">{COLUMN_LABELS[c] ?? c}</dt>
                    <dd>
                      {LONG_COLUMNS.includes(c) ? (
                        <textarea
                          className={cn(inputClass, "h-auto min-h-16 py-2 resize-y")}
                          rows={Math.min(8, Math.max(2, Math.ceil(row[c].length / 40)))}
                          value={row[c]}
                          onChange={(e) => setRow({ ...row, [c]: e.target.value })}
                        />
                      ) : (
                        <input className={inputClass} value={row[c]} onChange={(e) => setRow({ ...row, [c]: e.target.value })} />
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              {info.headers.length > 0 && PARTNER_LIST_COLUMNS.some((c) => !info.headers.includes(c)) && (
                <p className="text-xs text-destructive">
                  スプレッドシートに無い見出し：{PARTNER_LIST_COLUMNS.filter((c) => !info.headers.includes(c)).join("、")}
                </p>
              )}
              <Button onClick={add} disabled={saving || !row.id || !row.name}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ListPlus className="w-4 h-4" />}
                パートナー一覧に追加
              </Button>
            </div>
          )}
        </>
      )}
    </Step>
  )
}

/** 掲載済みの行を読み込んで直す。変えたセルだけ書き換える */
function EditListedRow({ p, id, sheet, headers }: { p: Partner; id: string; sheet: string; headers: string[] }) {
  const { run, saving } = useAdmin()
  const [orig, setOrig] = useState<Record<string, string> | null>(null)
  const [row, setRow] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const columns = headers.filter(Boolean)
  const changed = orig ? columns.filter((c) => (row[c] ?? "") !== (orig[c] ?? "")) : []

  const open = async () => {
    setLoading(true)
    setError("")
    try {
      const r = await fetchPartnerListRow(id)
      setOrig(r)
      setRow(r)
    } catch (e) {
      setError(e instanceof Error && e.message.startsWith("不明な操作です") ? "GAS を 3.1.0 以降にすると、ここで直せます。" : e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }
  const save = () => {
    if (!orig || !changed.length) return
    if (changed.includes("id") && !ID_PATTERN.test((row.id ?? "").trim())) return alert("表示用IDは半角英数字・-・_・. だけにしてください（ロゴのファイル名になります）")
    const values = Object.fromEntries(changed.map((c) => [c, c === "id" ? row[c].trim() : row[c]]))
    run({ action: "updatePartnerListRow", name: p.name, id, row: values })
      .then(() => setOrig(null))
      .catch(() => {})
  }

  if (!orig) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">パートナー一覧（{sheet}）に、表示用ID「{id}」で載っています。</p>
        <Button size="sm" variant="outline" disabled={loading} onClick={open}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Pencil className="w-4 h-4" />} 載っている内容を直す
        </Button>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">パートナー一覧（{sheet}）に載っている「{id}」の内容です。変えた欄だけ書き込みます{changed.includes("id") ? "（表示用IDを変えたら、下の「ホームページの画像を差し替える」でロゴも出し直してください）" : ""}。</p>
      <dl className="grid gap-x-3 gap-y-2 sm:grid-cols-[10rem_minmax(0,1fr)] text-sm">
        {columns.map((c) => (
          <div key={c} className="contents">
            <dt className={cn("text-xs sm:pt-2", changed.includes(c) ? "text-primary font-bold" : "text-muted-foreground")}>{COLUMN_LABELS[c] ?? c}</dt>
            <dd>
              {(LONG_COLUMNS as readonly string[]).includes(c) ? (
                <textarea
                  className={cn(inputClass, "h-auto min-h-16 py-2 resize-y")}
                  rows={Math.min(8, Math.max(2, Math.ceil((row[c] ?? "").length / 40)))}
                  value={row[c] ?? ""}
                  onChange={(e) => setRow({ ...row, [c]: e.target.value })}
                />
              ) : (
                <input className={inputClass} value={row[c] ?? ""} onChange={(e) => setRow({ ...row, [c]: e.target.value })} />
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={save} disabled={saving || !changed.length || !(row.id ?? "").trim() || !(row.name ?? "").trim()}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {changed.length ? `変更を保存（${changed.length}項目）` : "変更はありません"}
        </Button>
        <Button size="sm" variant="ghost" disabled={saving} onClick={() => setOrig(null)}>
          <X className="w-4 h-4" /> やめる
        </Button>
      </div>
    </div>
  )
}

/* ─── 3. GitHub の画像 ─── */

function GitHubStep({ p, fields, initialId }: { p: Partner; fields: Record<string, string>; initialId: string }) {
  const { run, saving, data } = useAdmin()
  const [id, setId] = useState(initialId)
  const [busy, setBusy] = useState("")
  const targets = data?.githubTargets ?? []
  const done = parseGitHubDone(String(p.progress["GitHub反映"] || ""))
  const announce = String(p.progress["締結画像"] || "")
  const folderUrl = String(p.progress["団体フォルダ"] || "")
  const logoUrls = (fields["ロゴ画像URL"] ?? "").split(/\s+/).filter((u) => /^https?:\/\//.test(u))
  const idOk = ID_PATTERN.test(id.trim())

  const exec = async (key: string, action: Parameters<typeof run>[0]) => {
    setBusy(key)
    try {
      await run(action)
    } catch (e) {
      // ロゴがすでにある → 確認して上書き
      if (/上書き/.test(String((e as Error)?.message)) && confirm(`${String((e as Error).message)}\n\n上書きしますか？`)) {
        await run({ action: "pushToGitHub", name: p.name, target: key, id: id.trim(), overwrite: true, logoUrls }).catch(() => {})
      }
    } finally {
      setBusy("")
    }
  }

  if (targets.length === 0) {
    return (
      <Step n={3} title="ホームページの画像を差し替える">
        <p className="text-sm text-muted-foreground">GAS を 2.5.0 以降にすると、ここから CBP.png と HP 用ロゴをコミットできます。</p>
      </Step>
    )
  }
  return (
    <Step n={3} title="ホームページの画像を差し替える">
      <p className="text-sm text-muted-foreground mb-3">
        CB パートナーページの告知画像を締結画像①に差し替え、団体のロゴを FSIF HP・CB HP に置きます。ロゴは団体フォルダのもの（無ければ申請のロゴ）を使います。押すとすぐ本番のホームページに反映されます。
      </p>
      <div className="flex flex-wrap items-end gap-3 mb-3">
        <label className="text-sm space-y-1">
          <span className="block text-xs text-muted-foreground">表示用ID（パートナー一覧と同じ）</span>
          <input className={cn(inputClass, "w-40")} value={id} onChange={(e) => setId(e.target.value)} />
        </label>
      </div>
      <ul className="divide-y divide-border/60">
        {targets.map((t) => {
          const needsLogo = t.path.includes("{id}")
          const path = t.path.replace("{id}", id.trim() || "{id}")
          const reason = !t.ready
            ? "GitHub のトークンが未設定"
            : needsLogo
              ? !idOk ? "表示用IDを入れる" : !folderUrl && logoUrls.length === 0 ? "先に団体フォルダにロゴを置く" : ""
              : !announce ? "先に締結画像①を作る" : ""
          return (
            <li key={t.key} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="font-medium">{t.label}</span>
              <a href={`https://github.com/${t.repo}/blob/main/${path}`} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-primary break-all">
                差し替え先を見る
              </a>
              <span className="ml-auto flex items-center gap-2">
                {done.get(t.key) && <Tag tone="sky">済み {done.get(t.key)}</Tag>}
                {reason && <span className="text-xs text-muted-foreground">{reason}</span>}
                <Button size="sm" variant="outline" disabled={saving || !!reason} onClick={() => exec(t.key, { action: "pushToGitHub", name: p.name, target: t.key, id: id.trim(), logoUrls })}>
                  {busy === t.key ? <Loader2 className="w-4 h-4 animate-spin" /> : <Github className="w-4 h-4" />}
                  {done.get(t.key) ? "もう一度差し替える" : "差し替える"}
                </Button>
              </span>
            </li>
          )
        })}
      </ul>
    </Step>
  )
}
