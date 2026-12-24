"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { AlertTriangle, ChevronRight, Clock, ListTodo, Plus, Search, ShieldCheck, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ACTIVE_STAGES, STAGES, aliasesOf, formatShort, isOn, todayISO, type Partner, type StageKey } from "@/lib/admin/model"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { FormsOverview } from "./form-responses"
import { NEXT_TASK } from "./sections"
import { Panel, StageBadge, StatusSelect, Tag, inputClass } from "./ui"

type Filter = "active" | "sales" | "closed" | "all" | StageKey

const FILTERS: { key: Filter; label: string }[] = [
  { key: "active", label: "進行中" },
  { key: "sales", label: "営業中" },
  { key: "closed", label: "完了・終了" },
  { key: "all", label: "すべて" },
]

export function partnerHref(name: string) {
  return `/admin/partner/?name=${encodeURIComponent(name)}`
}

export function Dashboard() {
  const { partners, data } = useAdmin()
  const [filter, setFilter] = useState<Filter>("active")
  const [owner, setOwner] = useState("")
  const [query, setQuery] = useState("")
  const [adding, setAdding] = useState(false)

  const owners = useMemo(() => [...new Set(partners.map((p) => p.owner).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ja")), [partners])

  const active = partners.filter((p) => ACTIVE_STAGES.includes(p.stage))
  // 期限超過・3日以内の期限・上長確認待ちを、団体ごとに1行にまとめる（期限の早い順）
  const today = active
    .map((p) => ({ p, deadline: p.overdue ?? (p.nextDeadline && p.nextDeadline.daysLeft <= 3 ? p.nextDeadline : null), supervisor: p.needsSupervisor && needsSupervisorNow(p) }))
    .filter((x) => x.deadline || x.supervisor)
    .sort((a, b) => (a.deadline?.due.getTime() ?? Infinity) - (b.deadline?.due.getTime() ?? Infinity) || a.p.name.localeCompare(b.p.name, "ja"))

  const rows = partners
    .filter((p) => {
      if (filter === "active") return ACTIVE_STAGES.includes(p.stage)
      if (filter === "sales") return p.stage === "sales"
      if (filter === "closed") return ["done", "rejected", "declined"].includes(p.stage)
      if (filter === "all") return true
      return p.stage === filter
    })
    .filter((p) => !owner || p.owner === owner)
    // つなげた申請名（正式名）でも探せる
    .filter((p) => !query || [p.name, ...aliasesOf(p)].some((n) => n.toLowerCase().includes(query.toLowerCase())))
    .sort((a, b) => STAGES[a.stage].order - STAGES[b.stage].order || (a.appliedAt || "9").localeCompare(b.appliedAt || "9") || a.name.localeCompare(b.name, "ja"))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">パートナー管理</h1>
          <p className="text-sm text-muted-foreground mt-1">申請から公表まで1カ月以内が目安です（マニュアル p.04）。</p>
        </div>
        <Button onClick={() => setAdding((v) => !v)}>
          {adding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {adding ? "閉じる" : "団体を追加"}
        </Button>
      </div>

      {data && data.warnings.length > 0 && (
        <details className="rounded-xl border border-cream/40 bg-cream/5 px-4 py-3 text-sm">
          <summary className="cursor-pointer text-cream">
            <span className="font-bold">管理シートに確認が必要なところが{data.warnings.length}件あります</span>
            <span className="text-xs ml-2">押すと内容が出ます</span>
          </summary>
          <ul className="mt-3 list-disc pl-5 space-y-1 text-muted-foreground">
            {data.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground mt-2">見出しの名前が違う場合は、シートの見出しか GAS（Code.gs）の候補を合わせてください。</p>
        </details>
      )}

      {adding && (
        <AddPartnerForm
          owners={owners}
          onDone={(name) => {
            setAdding(false)
            // 追加した団体が一覧に出るようにする
            setFilter("all")
            setOwner("")
            setQuery(name)
          }}
        />
      )}

      <TodayList items={today} />

      {/* 工程ごとの件数。押すと下の一覧がその工程だけになる */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {ACTIVE_STAGES.map((s) => {
          const list = active.filter((p) => p.stage === s)
          const late = list.filter((p) => p.overdue).length
          return (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(filter === s ? "active" : s)}
              className={cn(
                "glass-card rounded-lg p-3 text-left transition-colors hover:border-primary/50",
                filter === s && "border-primary/70 bg-primary/10",
              )}
            >
              <p className="text-xs text-muted-foreground">{STAGES[s].label}</p>
              <p className="text-2xl font-bold text-cream tabular-nums mt-1">{list.length}</p>
              {late > 0 && <p className="text-[11px] text-destructive font-bold">期限超過 {late}</p>}
            </button>
          )
        })}
      </div>

      <FormsOverview />

      <Panel
        title="団体一覧"
        aside={<span className="text-xs text-muted-foreground">{rows.length}件</span>}
      >
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="flex rounded-lg bg-secondary/50 p-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn("px-3 py-1 rounded-md text-sm transition-colors", filter === f.key ? "bg-ocean text-star font-bold" : "text-muted-foreground hover:text-foreground")}
              >
                {f.label}
              </button>
            ))}
          </div>
          {!FILTERS.some((f) => f.key === filter) && (
            <Tag tone="sky">
              {STAGES[filter as StageKey].label}
              <button type="button" onClick={() => setFilter("active")} aria-label="絞り込みを解除">
                <X className="w-3 h-3" />
              </button>
            </Tag>
          )}
          <select className={cn(inputClass, "w-auto")} value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="担当者で絞り込み">
            <option value="">担当者：すべて</option>
            {owners.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <div className="relative flex-1 min-w-48">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input className={cn(inputClass, "pl-9")} placeholder="団体名で検索" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">該当する団体はありません</p>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-medium">団体名</th>
                  <th className="py-2 pr-3 font-medium">工程</th>
                  <th className="py-2 pr-3 font-medium">連絡状況</th>
                  <th className="py-2 pr-3 font-medium">担当者</th>
                  <th className="py-2 pr-3 font-medium">申請日</th>
                  <th className="py-2 pr-3 font-medium">公表予定日</th>
                  <th className="py-2 font-medium">次の期限</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.name} className="border-b border-border/50 last:border-0 hover:bg-secondary/30">
                    <td className="py-2.5 pr-3">
                      <Link href={partnerHref(p.name)} className="font-bold hover:text-primary hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3"><StageBadge stage={p.stage} /></td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{p.status || "—"}</td>
                    <td className="py-2.5 pr-3">
                      {p.owner || <span className="text-muted-foreground">未設定</span>}
                      {p.ownerIndex && p.needsSupervisor && (
                        <Tag tone="sky" className="ml-1.5">{p.ownerIndex}団体目</Tag>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatShort(p.appliedAt)}</td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {formatShort(p.plannedPublish)}
                      {p.postponeCount > 0 && <Tag tone="cream" className="ml-1.5">延期{p.postponeCount}</Tag>}
                    </td>
                    <td className="py-2.5">
                      {p.overdue ? (
                        <span className="text-destructive font-bold">{p.overdue.dueText} 超過</span>
                      ) : p.nextDeadline ? (
                        <span className={cn(p.nextDeadline.daysLeft <= 3 && "text-cream")}>
                          {p.nextDeadline.dueText}
                          <span className="text-xs text-muted-foreground ml-1">（あと{p.nextDeadline.daysLeft}日）</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}

/** 今の工程で上長確認がまだ済んでいないか */
function needsSupervisorNow(p: Partner) {
  if (p.stage === "review") return !isOn(p.progress.審査_上長確認)
  if (p.stage === "production" || p.stage === "proof") return !isOn(p.progress.原稿_上長確認)
  return false
}

type TodayItem = { p: Partner; deadline: Partner["nextDeadline"] | null; supervisor: boolean }

function TodayList({ items }: { items: TodayItem[] }) {
  return (
    <Panel title={<><ListTodo className="w-4 h-4 text-primary" /> 今日やること</>} aside={<span className="text-xs text-muted-foreground">{items.length}件</span>}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">急ぎの作業はありません。</p>
      ) : (
        <ul className="divide-y divide-border/50 -mx-2">
          {items.map(({ p, deadline, supervisor }) => (
            <li key={p.name}>
              <Link href={partnerHref(p.name)} className="flex items-center gap-3 rounded-md px-2 py-3 hover:bg-secondary/50 group">
                <span className="flex-1 min-w-0 space-y-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold group-hover:text-primary">{p.name}</span>
                    <StageBadge stage={p.stage} />
                    {p.overdue ? <Tag tone="danger"><AlertTriangle className="w-3 h-3" /> 期限超過</Tag> : deadline && <Tag tone="cream"><Clock className="w-3 h-3" /> {deadline.daysLeft <= 0 ? "今日が期限" : `あと${deadline.daysLeft}日`}</Tag>}
                    {supervisor && <Tag tone="sky"><ShieldCheck className="w-3 h-3" /> 上長確認が必要</Tag>}
                  </span>
                  <span className="block text-sm">{NEXT_TASK[p.stage]}</span>
                  <span className="block text-xs text-muted-foreground">
                    {deadline && `${deadline.label}：${deadline.dueText}`}
                    {deadline && " ／ "}担当：{p.owner || "未設定"}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function AddPartnerForm({ owners, onDone }: { owners: string[]; onDone: (name: string) => void }) {
  const { run, saving, data } = useAdmin()
  const [name, setName] = useState("")
  const [status, setStatus] = useState("未連絡")
  const [owner, setOwner] = useState("")
  const [appliedAt, setAppliedAt] = useState("")
  return (
    <Panel title="団体を追加" aside={<span className="text-xs text-muted-foreground">営業リストに1行追加します</span>}>
      <form
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await run({ action: "addPartner", name: name.trim(), status, owner: owner.trim(), appliedAt })
            onDone(name.trim())
          } catch {
            // エラーは通知に出る
          }
        }}
      >
        <label className="lg:col-span-2 text-sm space-y-1">
          <span className="text-muted-foreground">団体名</span>
          <input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="text-sm space-y-1">
          <span className="text-muted-foreground">連絡状況</span>
          <StatusSelect
            label="連絡状況"
            value={status}
            options={data?.statusOptions ?? []}
            notes={data?.statusNotes}
            onChange={(v) => {
              setStatus(v)
              if (v === "申請" && !appliedAt) setAppliedAt(todayISO())
            }}
          />
        </div>
        <label className="text-sm space-y-1">
          <span className="text-muted-foreground">担当者</span>
          <input className={inputClass} list="owner-list" value={owner} onChange={(e) => setOwner(e.target.value)} />
          <datalist id="owner-list">
            {owners.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </label>
        <label className="text-sm space-y-1">
          <span className="text-muted-foreground">申請日（申請済みなら）</span>
          <input type="date" className={inputClass} value={appliedAt} onChange={(e) => setAppliedAt(e.target.value)} />
        </label>
        <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
          <Button type="submit" disabled={saving || !name.trim()}>
            追加する
          </Button>
        </div>
      </form>
    </Panel>
  )
}
