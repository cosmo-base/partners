"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import { ArrowDown } from "lucide-react"
import { type StageKey } from "@/lib/admin/model"

/** 団体の詳細にある、折りたためる欄 */
export type SectionId = "forms" | "announce" | "publish" | "checks" | "checklist" | "mails" | "progress" | "sales" | "history"

/** 工程ごとに、初めから開いておく欄（その工程で使うもの） */
const OPEN_AT: Record<StageKey, SectionId[]> = {
  sales: ["sales", "history"],
  intake: ["forms", "history"],
  review: ["forms", "history"],
  contract: ["announce", "mails", "history"],
  production: ["announce", "mails", "history"],
  proof: ["announce", "mails", "history"],
  publish: ["announce", "publish", "checks", "history"],
  done: ["history"],
  rejected: ["mails", "history"],
  declined: ["history"],
}
const ALL: SectionId[] = ["forms", "announce", "publish", "checks", "checklist", "mails", "progress", "sales", "history"]

type Ctx = {
  isOpen: (id: SectionId) => boolean
  toggle: (id: SectionId) => void
  /** 開いて、そこまで移動する */
  reveal: (id: SectionId) => void
  setAll: (open: boolean) => void
  allOpen: boolean
}
const SectionsContext = createContext<Ctx | null>(null)
export const useSections = () => useContext(SectionsContext)

export function SectionsProvider({ stage, children }: { stage: StageKey; children: ReactNode }) {
  // 手で開け閉めした分。工程が進んだら、その工程の初めの形に戻す
  const [manual, setManual] = useState<{ stage: StageKey; open: Partial<Record<SectionId, boolean>> }>({ stage, open: {} })
  const own = manual.stage === stage ? manual.open : {}
  const isOpen = (id: SectionId) => own[id] ?? OPEN_AT[stage].includes(id)
  const set = (open: Partial<Record<SectionId, boolean>>) => setManual((m) => ({ stage, open: { ...(m.stage === stage ? m.open : {}), ...open } }))
  const value: Ctx = {
    isOpen,
    toggle: (id) => set({ [id]: !isOpen(id) }),
    reveal: (id) => {
      set({ [id]: true })
      // 開いたあとの高さで移動する
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })))
    },
    setAll: (open) => set(Object.fromEntries(ALL.map((id) => [id, open]))),
    allOpen: ALL.every(isOpen),
  }
  return <SectionsContext.Provider value={value}>{children}</SectionsContext.Provider>
}

/** 「〇〇を開く」：欄を開いて、そこまで移動する */
export function JumpTo({ to, children }: { to: SectionId; children: ReactNode }) {
  const sections = useSections()
  return (
    <button
      type="button"
      onClick={() => sections?.reveal(to)}
      className="inline-flex items-center gap-1 rounded-md border border-primary/40 px-2 py-0.5 text-xs text-primary hover:bg-primary/10 whitespace-nowrap"
    >
      {children} <ArrowDown className="w-3 h-3" />
    </button>
  )
}

export function OpenAllButton() {
  const s = useSections()
  if (!s) return null
  return (
    <button type="button" onClick={() => s.setAll(!s.allOpen)} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2">
      {s.allOpen ? "すべての欄を閉じる" : "すべての欄を開く"}
    </button>
  )
}

/** ダッシュボードに出す、工程ごとの「次にやること」 */
export const NEXT_TASK: Partial<Record<StageKey, string>> = {
  intake: "申請の内容を確認して、受付を完了する",
  review: "審査して、結果を記録する",
  contract: "締結と公表日を連絡する",
  production: "原稿と画像を作って、先方に送る",
  proof: "先方の承認を確認する（修正依頼があれば直す）",
  publish: "HP・note・SNS で公表する",
}
