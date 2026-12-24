"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { Check, ChevronDown, Copy } from "lucide-react"
import { STAGES, type StageKey } from "@/lib/admin/model"
import { cn } from "@/lib/utils"
import { useSections, type SectionId } from "./sections"

/** section を付けると、見出しを押して開け閉めできる（書きかけを残すため、閉じても中身は消さずに隠す） */
export function Panel({ title, aside, children, className, section }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; section?: SectionId }) {
  const sections = useSections()
  if (section && sections) {
    const open = sections.isOpen(section)
    return (
      <section id={`section-${section}`} className={cn("glass-card rounded-xl scroll-mt-20", className)}>
        <div className="flex items-center gap-3 pr-5">
          <h2 className="flex-1 min-w-0 font-bold">
            <button type="button" aria-expanded={open} onClick={() => sections.toggle(section)} className="w-full flex items-center gap-2 text-left px-5 py-4 hover:text-primary">
              <ChevronDown className={cn("w-4 h-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
              {title}
            </button>
          </h2>
          {aside}
        </div>
        <div hidden={!open} className="px-5 pb-5">{children}</div>
      </section>
    )
  }
  return (
    <section className={cn("glass-card rounded-xl p-5", className)}>
      {(title || aside) && (
        <div className="flex items-center justify-between gap-3 mb-4">
          {title && <h2 className="font-bold flex items-center gap-2">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

const STAGE_STYLE: Record<StageKey, string> = {
  sales: "bg-secondary text-muted-foreground",
  intake: "bg-primary/15 text-primary",
  review: "bg-primary/15 text-primary",
  contract: "bg-primary/15 text-primary",
  production: "bg-primary/15 text-primary",
  proof: "bg-primary/15 text-primary",
  publish: "bg-cream/15 text-cream",
  done: "bg-ocean/30 text-star",
  rejected: "bg-secondary text-muted-foreground",
  declined: "bg-secondary text-muted-foreground",
}

export function StageBadge({ stage, className }: { stage: StageKey; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded px-2 py-0.5 text-xs font-bold whitespace-nowrap", STAGE_STYLE[stage], className)}>
      {STAGES[stage].short}
    </span>
  )
}

export function Tag({ children, tone = "muted", className }: { children: ReactNode; tone?: "muted" | "sky" | "cream" | "danger"; className?: string }) {
  const tones = {
    muted: "bg-secondary text-muted-foreground",
    sky: "bg-primary/15 text-primary",
    cream: "bg-cream/15 text-cream",
    danger: "bg-destructive/15 text-destructive",
  }
  return <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap", tones[tone], className)}>{children}</span>
}

export function CopyButton({ text, label = "コピー" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs hover:bg-secondary transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "コピーしました" : label}
    </button>
  )
}

/**
 * 連絡状況の選択。開いた一覧には「状況：意味」を出し、選んだあとは状況だけを出す
 * （ふつうの select では、選んだあとの表示と選択肢の文を変えられないため）
 */
export function StatusSelect({
  value, options, notes, onChange, disabled, allowEmpty, className, label,
}: {
  value: string
  options: string[]
  notes?: Record<string, string>
  onChange: (v: string) => void
  disabled?: boolean
  /** 空欄（未選択）も選べる */
  allowEmpty?: boolean
  className?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  // 一覧は body 直下に出す（パネルの重なり順の中に置くと、下のパネルに隠れるため）
  const [pos, setPos] = useState<{ left: number; top: number; minWidth: number } | null>(null)
  useEffect(() => {
    if (!open) return
    const place = () => {
      const r = box.current?.getBoundingClientRect()
      if (r) setPos({ left: r.left, top: r.bottom + 4, minWidth: r.width })
    }
    place()
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === "Escape") setOpen(false)
        return
      }
      const t = e.target as Node
      if (!box.current?.contains(t) && !list.current?.contains(t)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", close)
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", close)
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [open])
  const items = [...(allowEmpty ? [""] : []), ...options]
  const pick = (v: string) => {
    setOpen(false)
    if (v !== value) onChange(v)
  }
  return (
    <div ref={box} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={cn(inputClass, "flex items-center justify-between gap-2 text-left")}
      >
        <span className={cn(!value && "text-muted-foreground")}>{value || "（空欄）"}</span>
        <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
      </button>
      {open && pos && createPortal(
        <ul
          ref={list}
          role="listbox"
          style={{ left: pos.left, top: pos.top, minWidth: pos.minWidth }}
          className="fixed z-50 w-max max-w-[min(26rem,90vw)] max-h-[60vh] overflow-y-auto rounded-md border border-border bg-background shadow-lg py-1"
        >
          {items.map((o) => (
            <li key={o || "(empty)"}>
              <button
                type="button"
                role="option"
                aria-selected={o === value}
                onClick={() => pick(o)}
                className={cn("w-full text-left px-3 py-1.5 text-sm hover:bg-secondary/70", o === value && "bg-secondary/50 font-bold")}
              >
                {o || "（空欄）"}
                {o && notes?.[o] && notes[o] !== o && <span className="text-xs text-muted-foreground font-normal">：{notes[o]}</span>}
              </button>
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </div>
  )
}

export const inputClass =
  "h-9 w-full rounded-md border border-input bg-secondary/50 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-50"

export function CheckRow({ checked, onChange, disabled, children, hint }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className={cn("flex items-start gap-3 rounded-lg px-3 py-2.5 cursor-pointer hover:bg-secondary/50 transition-colors", disabled && "opacity-60 cursor-wait")}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 shrink-0 accent-[var(--sky-blue)]"
      />
      <span className="text-sm leading-snug flex-1">
        <span className={cn(checked && "text-muted-foreground line-through decoration-muted-foreground/50")}>{children}</span>
        {hint && <span className="block text-xs text-muted-foreground mt-0.5">{hint}</span>}
      </span>
    </label>
  )
}
