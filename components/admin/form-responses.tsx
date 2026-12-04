"use client"

import Link from "next/link"
import { useMemo, useState, type ReactNode } from "react"
import { ChevronDown, ExternalLink, FileText, Inbox, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  FORM_KEYS, FORM_SUMMARY, addDays, formatShort, groupResponses, parseDate, toISODate,
  type FormKey, type FormResponse, type Partner,
} from "@/lib/admin/model"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { partnerHref } from "./dashboard"
import { Panel, Tag } from "./ui"

/** 回答を団体ごとにまとめる（data・partners が変わったときだけ計算） */
export function useFormResponses() {
  const { data, partners } = useAdmin()
  return useMemo(() => groupResponses(data, partners), [data, partners])
}

const FORM_TONE: Record<FormKey, "sky" | "cream" | "muted"> = { join: "cream", update: "sky", event: "muted", library: "muted" }
const RECENT_DAYS = 14

/* ─────────── 団体の詳細：フォームの回答 ─────────── */

export function PartnerForms({ p }: { p: Partner }) {
  const { data } = useAdmin()
  const { byPartner } = useFormResponses()
  const list = byPartner.get(p.name) ?? []
  const configured = FORM_KEYS.some((k) => data?.forms?.[k]?.configured)
  if (!data?.forms || !configured) return null
  return (
    <Panel
      title={<><Inbox className="w-4 h-4 text-primary" /> フォームの回答</>}
      aside={<span className="text-xs text-muted-foreground">{list.length}件</span>}
    >
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">この団体の回答はありません（企業・団体名で照合しています）。</p>
      ) : (
        <div className="space-y-2">
          {list.map((r, i) => (
            <ResponseCard
              key={`${r.form}-${r.timestamp}-${i}`}
              r={r}
              // 種類ごとの最新だけ開いておく
              defaultOpen={list.findIndex((x) => x.form === r.form) === i}
              action={r.form === "join" && !p.appliedAt ? <RecordApplication p={p} r={r} /> : null}
            />
          ))}
        </div>
      )}
    </Panel>
  )
}

/** 申請フォームのタイムスタンプを申請日として受け付ける */
function RecordApplication({ p, r }: { p: Partner; r: FormResponse }) {
  const { run, saving } = useAdmin()
  const d = parseDate(r.timestamp)
  if (!d) return null
  const date = toISODate(d)
  return (
    <Button
      size="sm"
      disabled={saving}
      onClick={() =>
        run([
          { action: "setProgress", name: p.name, fields: { 申請日: date }, label: "申請を受け付けた" },
          { action: "setStatus", name: p.name, status: "申請" },
        ]).catch(() => {})
      }
    >
      この申請を受け付ける（申請日 {formatShort(date)}）
    </Button>
  )
}

/* ─────────── ダッシュボード：最近の回答・団体に結び付かない回答 ─────────── */

export function FormsOverview() {
  const { data } = useAdmin()
  const { byPartner, unmatched } = useFormResponses()
  const [showAll, setShowAll] = useState(false)
  if (!data?.forms) return null
  const configured = FORM_KEYS.filter((k) => data.forms?.[k]?.configured)
  if (configured.length === 0) return null

  const since = toISODate(addDays(new Date(), -RECENT_DAYS))
  const recent = [...byPartner.entries()]
    .flatMap(([name, list]) => list.map((r) => ({ name, r })))
    .filter(({ r }) => r.timestamp >= since)
    .sort((a, b) => b.r.timestamp.localeCompare(a.r.timestamp))
  const missing = FORM_KEYS.filter((k) => !data.forms?.[k]?.configured)
  const shown = showAll ? unmatched : unmatched.slice(0, 5)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        title={<><Inbox className="w-4 h-4 text-primary" /> 最近のフォーム回答</>}
        aside={<span className="text-xs text-muted-foreground">直近{RECENT_DAYS}日・{recent.length}件</span>}
      >
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">直近{RECENT_DAYS}日の回答はありません。</p>
        ) : (
          <ul className="divide-y divide-border/60 -my-2 max-h-80 overflow-y-auto">
            {recent.map(({ name, r }, i) => (
              <li key={`${r.form}-${r.timestamp}-${i}`}>
                <Link href={partnerHref(name)} className="flex items-center gap-2 py-2 text-sm hover:text-primary">
                  <Tag tone={FORM_TONE[r.form]}>{r.label}</Tag>
                  <span className="font-medium truncate">{name}</span>
                  <span className="ml-auto text-xs text-muted-foreground tabular-nums whitespace-nowrap">{formatShort(r.timestamp)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {data.formsCachedAt && (
          <p className="text-xs text-muted-foreground mt-3">{data.formsCachedAt} 時点の回答です（最大10分前）。新しい回答を見るには右上の「更新」を押してください。</p>
        )}
        {missing.length > 0 && (
          <p className="text-xs text-muted-foreground mt-3">
            未設定のフォーム：{missing.map((k) => labelOf(k)).join("、")}（GAS のスクリプト プロパティに ID を入れると表示されます）
          </p>
        )}
      </Panel>

      <Panel
        title={<><FileText className="w-4 h-4 text-cream" /> 団体に結び付かない回答</>}
        aside={<span className="text-xs text-muted-foreground">{unmatched.length}件</span>}
      >
        {unmatched.length === 0 ? (
          <p className="text-sm text-muted-foreground">すべての回答が営業リストの団体に結び付いています。</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground mb-3">
              企業・団体名が営業リストのどの団体とも一致しない回答です。新しい申請なら営業リストに追加し、表記違いならシートの団体名をそろえてください。
            </p>
            <div className="space-y-2">
              {shown.map((r, i) => (
                <ResponseCard key={`${r.form}-${r.timestamp}-${i}`} r={r} showName action={r.form === "join" && r.name ? <AddFromApplication r={r} /> : null} />
              ))}
            </div>
            {unmatched.length > shown.length && (
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => setShowAll(true)}>
                残り{unmatched.length - shown.length}件を表示
              </Button>
            )}
          </>
        )}
      </Panel>
    </div>
  )
}

function labelOf(k: FormKey) {
  return { join: "パートナー申請", update: "パートナー修正", event: "イベント登壇申請", library: "CBLパートナー資料" }[k]
}

/** 申請フォームの回答から、営業リストに団体を追加する（連絡状況「申請」・申請日＝タイムスタンプ） */
function AddFromApplication({ r }: { r: FormResponse }) {
  const { run, saving } = useAdmin()
  const d = parseDate(r.timestamp)
  return (
    <Button
      size="sm"
      disabled={saving}
      onClick={() =>
        run({ action: "addPartner", name: r.name, status: "申請", owner: "", appliedAt: d ? toISODate(d) : "" }).catch(() => {})
      }
    >
      <Plus className="w-4 h-4" /> 営業リストに追加（申請として受付）
    </Button>
  )
}

/* ─────────── 回答1件 ─────────── */

function ResponseCard({ r, defaultOpen = false, showName = false, action }: { r: FormResponse; defaultOpen?: boolean; showName?: boolean; action?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  const summary = FORM_SUMMARY[r.form].map((k) => r.fields[k]).filter(Boolean).join("・")
  const entries = Object.entries(r.fields)
  return (
    <div className="rounded-lg border border-border/60 bg-secondary/20">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm" aria-expanded={open}>
        <Tag tone={FORM_TONE[r.form]}>{r.label}</Tag>
        <span className="min-w-0 truncate">
          {showName && <span className="font-bold mr-2">{r.name || "（団体名なし）"}</span>}
          <span className="text-muted-foreground">{summary}</span>
        </span>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums whitespace-nowrap">{r.timestamp}</span>
        <ChevronDown className={cn("w-4 h-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-3">
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">記入された項目はありません。</p>
          ) : (
            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[10rem_minmax(0,1fr)] text-sm">
              {entries.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-xs text-muted-foreground sm:pt-0.5">{k}</dt>
                  <dd className="min-w-0 break-words">
                    <FieldValue label={k} value={v} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {action && <div className="pt-1">{action}</div>}
        </div>
      )}
    </div>
  )
}

const URL_RE = /^https?:\/\/\S+$/

function FieldValue({ label, value }: { label: string; value: string }) {
  // 1つの欄に URL が複数行で入っていることがある（ロゴ画像URL など）
  const lines = value.split(/\n+/).map((s) => s.trim()).filter(Boolean)
  if (lines.length > 1 && lines.every((l) => URL_RE.test(l))) {
    return (
      <span className="block space-y-2">
        {lines.map((l) => (
          <FieldValue key={l} label={label} value={l} />
        ))}
      </span>
    )
  }
  if (URL_RE.test(value)) {
    const isImage = /ロゴ|画像/.test(label) && /\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(value)
    return (
      <span className="block space-y-2">
        {isImage && (
          // 外部の画像をそのまま表示する（読めなければリンクだけ残る）
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className="max-h-24 max-w-full rounded border border-border/60 bg-star/90 p-1" onError={(e) => (e.currentTarget.style.display = "none")} />
        )}
        <a href={value} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-start gap-1 break-all">
          {value}
          <ExternalLink className="w-3 h-3 mt-1 shrink-0" />
        </a>
      </span>
    )
  }
  return <span className="whitespace-pre-wrap">{value}</span>
}
