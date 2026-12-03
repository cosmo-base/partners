"use client"

import { useState, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { ChoiceGroup, FileDrop, FormError, FormSection, SubmitButton, SuccessPanel, TextAreaField, TextField, formClass } from "@/components/form/fields"
import { useSubmit } from "@/hooks/use-submit"
import { GAS_ENDPOINTS } from "@/lib/config"
import { UserFacingError, formToObject, postToGas, uploadToStorage, validateFile } from "@/lib/submit"
import { cn } from "@/lib/utils"

const PARTNER_TYPES = ["宇宙系企業", "宇宙系学生団体", "非宇宙系企業", "非宇宙系学生団体"] as const
const LOGO_EXTENSIONS = ["png", "jpg", "jpeg", "svg", "webp", "ai", "eps", "pdf"] as const

const SECTIONS = {
  furigana: "ふりがなの修正",
  partnerType: "パートナー種別の変更",
  activity: "活動・事業内容の修正",
  achievements: "主な実績の修正・追加",
  intros: "団体紹介文の修正",
  logo: "ロゴ画像の変更",
  sns: "SNS・各種リンクの修正",
} as const
type SectionKey = keyof typeof SECTIONS

const SNS_FIELDS = [
  ["snsHp", "HP（Webサイト）"],
  ["snsX", "X（旧Twitter）"],
  ["snsInsta", "Instagram"],
  ["snsFb", "Facebook"],
  ["snsNote", "note"],
  ["snsOther1", "その他①"],
  ["snsOther2", "その他②"],
] as const

/**
 * チェックで開閉する修正項目。
 * フォーム本体の外で定義しないと、再描画のたびに中身が作り直されて入力が消えるため注意。
 */
function EditSection({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className={cn("border rounded-lg transition-colors overflow-hidden", open ? "border-primary/50 bg-primary/5" : "border-border/50 bg-secondary/20 hover:bg-secondary/30")}>
      <label className="flex items-center justify-between p-4 cursor-pointer select-none">
        <span className="flex items-center gap-3">
          <input type="checkbox" checked={open} onChange={onToggle} className="w-5 h-5 accent-[var(--sky-blue)]" />
          <span className={cn("font-semibold", open && "text-primary")}>{title}</span>
        </span>
        <ChevronDown className={cn("w-5 h-5 text-muted-foreground transition-transform", open && "rotate-180 text-primary")} />
      </label>
      {open && <div className="px-4 pb-5 pt-4 border-t border-primary/20 space-y-5">{children}</div>}
    </div>
  )
}

export function UpdateForm() {
  const { isSubmitting, isSuccess, error, run } = useSubmit()
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    furigana: false, partnerType: false, activity: false, achievements: false, intros: false, logo: false, sns: false,
  })
  const [logo, setLogo] = useState<File | null>(null)

  const toggle = (key: SectionKey) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }))

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    run(async () => {
      const data: Record<string, string> = formToObject(form)

      const anySectionOpen = Object.values(open).some(Boolean)
      if (!anySectionOpen && !data.contactName && !data.email) {
        throw new UserFacingError("修正する項目にチェックを入れるか、担当者名・メールアドレスの変更内容をご入力ください。")
      }
      if (open.logo) {
        if (!logo) throw new UserFacingError("新しいロゴ画像を選択してください。")
        validateFile(logo, LOGO_EXTENSIONS)
        data.logoUrl = await uploadToStorage("logos", logo)
      }
      await postToGas(GAS_ENDPOINTS.update, data)
    })
  }

  if (isSuccess) {
    return <SuccessPanel>情報修正の申請を受け付けました。反映まで今しばらくお待ちください。</SuccessPanel>
  }

  return (
    <form onSubmit={handleSubmit} className={formClass}>
      <FormSection title="基本情報">
        <TextField name="companyName" label="企業・団体名" required placeholder="現在の企業・団体名をご記入ください" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <TextField name="contactName" label="担当者名" placeholder="変更がある場合のみ" autoComplete="name" />
          <TextField name="email" type="email" label="メールアドレス" placeholder="変更がある場合のみ" autoComplete="email" />
        </div>
      </FormSection>

      <FormSection title="修正する項目">
        <div className="space-y-3">
          <EditSection title={SECTIONS.furigana} open={open.furigana} onToggle={() => toggle("furigana")}>
            <TextField name="furigana" label="新しいふりがな" placeholder="こずもべーす" />
          </EditSection>

          <EditSection title={SECTIONS.partnerType} open={open.partnerType} onToggle={() => toggle("partnerType")}>
            <ChoiceGroup name="partnerType" label="新しいパートナー種別" options={PARTNER_TYPES} required />
          </EditSection>

          <EditSection title={SECTIONS.activity} open={open.activity} onToggle={() => toggle("activity")}>
            <TextAreaField name="activity" label="新しい活動・事業内容" required />
          </EditSection>

          <EditSection title={SECTIONS.achievements} open={open.achievements} onToggle={() => toggle("achievements")}>
            <TextAreaField name="achievementRewrite" label="主な実績【書き換え】" hint="現在の実績をすべて置き換える場合にご記入ください。" />
            <TextAreaField name="achievementAdd" label="主な実績【追加】" hint="現在の実績に追記する場合にご記入ください。" />
          </EditSection>

          <EditSection title={SECTIONS.intros} open={open.intros} onToggle={() => toggle("intros")}>
            <TextAreaField name="intro50" label="団体紹介の文章（50文字以下）" hint="用途：SNSでの紹介やロゴ掲載時のキャプション等" maxLength={50} rows={2} />
            <TextAreaField name="intro250" label="団体紹介の文章（250文字以下）" hint="用途：Cosmo Base内のチャンネルや公式HP、資料等" maxLength={250} rows={5} />
          </EditSection>

          <EditSection title={SECTIONS.logo} open={open.logo} onToggle={() => toggle("logo")}>
            <FileDrop
              name="logoFile"
              label="新しいロゴ画像"
              required
              hint="正方形および横長の透過PNG／AIデータを推奨します。"
              accept={LOGO_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
              file={logo}
              onFileChange={setLogo}
            />
          </EditSection>

          <EditSection title={SECTIONS.sns} open={open.sns} onToggle={() => toggle("sns")}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SNS_FIELDS.map(([name, label]) => (
                <TextField key={name} name={name} label={label} inputMode="url" placeholder="https://" />
              ))}
            </div>
          </EditSection>
        </div>
      </FormSection>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <FormError message={error} />
        <SubmitButton isSubmitting={isSubmitting}>チェックした内容で修正申請を送信する</SubmitButton>
      </div>
    </form>
  )
}
