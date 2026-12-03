"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MAX_UPLOAD_MB } from "@/lib/config"
import { cn } from "@/lib/utils"

const controlClass = "bg-secondary/50"

function RequiredMark() {
  return (
    <span className="ml-1.5 text-[10px] font-semibold bg-cream/15 text-cream px-1.5 py-0.5 rounded align-middle">
      必須
    </span>
  )
}

/* ─────────── 見出し ─────────── */

export function FormSection({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="text-lg font-bold border-b border-border/50 pb-2 flex items-center gap-2">
        {icon ?? <span className="w-1 h-5 bg-primary rounded-full" />}
        {title}
      </h2>
      {children}
    </section>
  )
}

/* ─────────── ラベル付き項目 ─────────── */

interface FieldProps {
  label: string
  htmlFor?: string
  required?: boolean
  hint?: ReactNode
  children: ReactNode
  className?: string
}

export function Field({ label, htmlFor, required, hint, children, className }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-sm font-medium mb-1.5">
        {label}
        {required && <RequiredMark />}
      </label>
      {hint && <p className="text-xs text-muted-foreground mb-2 leading-relaxed">{hint}</p>}
      {children}
    </div>
  )
}

/* ─────────── テキスト入力 ─────────── */

interface TextFieldProps extends Omit<React.ComponentProps<"input">, "name"> {
  name: string
  label: string
  hint?: ReactNode
}

export function TextField({ name, label, hint, required, className, ...props }: TextFieldProps) {
  return (
    <Field label={label} htmlFor={name} required={required} hint={hint} className={className}>
      <Input id={name} name={name} required={required} className={cn(controlClass, "h-11")} {...props} />
    </Field>
  )
}

interface TextAreaFieldProps extends Omit<React.ComponentProps<"textarea">, "name"> {
  name: string
  label: string
  hint?: ReactNode
}

/** maxLength を指定すると文字数カウンターを表示する */
export function TextAreaField({ name, label, hint, required, maxLength, className, rows = 4, ...props }: TextAreaFieldProps) {
  const [length, setLength] = useState(0)
  return (
    <Field label={label} htmlFor={name} required={required} hint={hint} className={className}>
      <textarea
        id={name}
        name={name}
        required={required}
        maxLength={maxLength}
        rows={rows}
        onInput={(e) => setLength(e.currentTarget.value.length)}
        className={cn(
          "w-full p-3 rounded-md border border-input text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/60",
          controlClass,
        )}
        {...props}
      />
      {maxLength && (
        <p className={cn("text-right text-xs mt-1", length >= maxLength ? "text-cream" : "text-muted-foreground")}>
          {length} / {maxLength}
        </p>
      )}
    </Field>
  )
}

/* ─────────── 選択肢（ラジオ／チェックボックス） ─────────── */

interface ChoiceGroupProps {
  name: string
  label: string
  options: readonly string[]
  type?: "radio" | "checkbox"
  required?: boolean
  hint?: ReactNode
  columns?: 2 | 3
  onChange?: (value: string) => void
}

export function ChoiceGroup({ name, label, options, type = "radio", required, hint, columns = 2, onChange }: ChoiceGroupProps) {
  return (
    <fieldset>
      <legend className="block text-sm font-medium mb-1.5">
        {label}
        {required && <RequiredMark />}
      </legend>
      {hint && <div className="text-xs text-muted-foreground mb-2 leading-relaxed">{hint}</div>}
      <div className={cn("grid grid-cols-1 gap-3", columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
        {options.map((option) => (
          <ChoiceOption
            key={option}
            type={type}
            name={name}
            value={option}
            required={type === "radio" ? required : undefined}
            onChange={onChange}
          >
            {option}
          </ChoiceOption>
        ))}
      </div>
    </fieldset>
  )
}

interface ChoiceOptionProps {
  type: "radio" | "checkbox"
  name: string
  value: string
  required?: boolean
  onChange?: (value: string) => void
  children: ReactNode
  className?: string
}

export function ChoiceOption({ type, name, value, required, onChange, children, className }: ChoiceOptionProps) {
  return (
    <label
      className={cn(
        "flex items-start gap-2.5 p-3 rounded-lg border border-border/50 bg-secondary/30 cursor-pointer transition-colors hover:bg-secondary/50",
        "has-[:checked]:border-primary/60 has-[:checked]:bg-primary/10",
        className,
      )}
    >
      <input
        type={type}
        name={name}
        value={value}
        required={required}
        onChange={(e) => onChange?.(e.target.value)}
        className="mt-0.5 w-4 h-4 shrink-0 accent-[var(--sky-blue)]"
      />
      <span className="text-sm leading-snug flex-1">{children}</span>
    </label>
  )
}

/* ─────────── ファイル選択 ─────────── */

interface FileDropProps {
  name: string
  label: string
  required?: boolean
  hint?: ReactNode
  accept?: string
  file: File | null
  onFileChange: (file: File | null) => void
}

export function FileDrop({ name, label, required, hint, accept, file, onFileChange }: FileDropProps) {
  const [isDragging, setIsDragging] = useState(false)

  return (
    <Field label={label} htmlFor={name} required={required} hint={hint}>
      <label
        htmlFor={name}
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          const dropped = e.dataTransfer.files?.[0]
          if (dropped) onFileChange(dropped)
        }}
        className={cn(
          "flex flex-col items-center justify-center w-full min-h-32 px-4 py-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors",
          isDragging ? "border-primary bg-primary/10" : "border-border/50 bg-secondary/20 hover:bg-secondary/40",
          file && "border-primary/50",
        )}
      >
        {file ? <FileText className="w-8 h-8 mb-2 text-primary" /> : <UploadCloud className="w-8 h-8 mb-2 text-muted-foreground" />}
        {file ? (
          <p className="text-sm text-center">
            <span className="font-semibold text-primary break-all">{file.name}</span>
            <span className="text-muted-foreground ml-2">({(file.size / 1024 / 1024).toFixed(1)}MB)</span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground text-center">
            <span className="font-semibold text-primary">クリックして選択</span>、またはドラッグ＆ドロップ
            <br />
            <span className="text-xs">最大{MAX_UPLOAD_MB}MBまで</span>
          </p>
        )}
        {/* ドラッグ＆ドロップでも選べるよう、required はフォーム送信時に検証する */}
        <input
          id={name}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {file && (
        <button
          type="button"
          onClick={() => onFileChange(null)}
          className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <X className="w-3 h-3" /> 選択を解除
        </button>
      )}
    </Field>
  )
}

/* ─────────── エラー・送信・完了 ─────────── */

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-star">
      <AlertCircle className="w-5 h-5 shrink-0 mt-px text-destructive" />
      <p className="leading-relaxed">{message}</p>
    </div>
  )
}

export function SubmitButton({ isSubmitting, children, submittingLabel = "送信中..." }: { isSubmitting: boolean; children: ReactNode; submittingLabel?: string }) {
  return (
    <Button type="submit" disabled={isSubmitting} className="w-full h-14 text-base md:text-lg font-bold shadow-md">
      {isSubmitting ? (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          {submittingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  )
}

interface SuccessPanelProps {
  title?: string
  children: ReactNode
  /** Googleフォーム送信など、到達を確認できない場合の注記を出す */
  unverified?: boolean
}

export function SuccessPanel({ title = "送信が完了しました", children, unverified }: SuccessPanelProps) {
  return (
    <div className="rounded-xl p-8 md:p-10 text-center border border-primary/30 bg-primary/5 backdrop-blur-sm shadow-lg animate-in fade-in zoom-in-95 duration-300">
      <CheckCircle2 className="w-16 h-16 text-primary mx-auto mb-4" />
      <h2 className="text-2xl font-bold mb-3">{title}</h2>
      <div className="text-muted-foreground leading-relaxed mb-8">{children}</div>
      {unverified && (
        <p className="text-xs text-muted-foreground mb-6">数日経っても連絡がない場合は、お手数ですが再度お申し込みください。</p>
      )}
      <Button asChild className="px-8 h-11">
        <Link href="/">パートナーページに戻る</Link>
      </Button>
    </div>
  )
}

export const formClass = "glass-card rounded-xl p-6 md:p-8 space-y-10 shadow-lg"
