"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { ChoiceGroup, FileDrop, FormError, FormSection, SubmitButton, SuccessPanel, TextAreaField, TextField, formClass } from "@/components/form/fields"
import { useSubmit } from "@/hooks/use-submit"
import { GAS_ENDPOINTS } from "@/lib/config"
import { UserFacingError, formToObject, postToGas, uploadToStorage, validateFile } from "@/lib/submit"

const DOCUMENT_TYPES = ["イベント資料", "活動報告", "チラシ", "その他"] as const
const TARGET_LEVELS = ["初心者向け", "中級者向け", "上級者向け", "中級者以上向け", "全レベル"] as const
const CATEGORIES = ["宇宙開発", "天文・観測", "宇宙ビジネス", "エンタメ", "ニュース", "その他"] as const
const DOCUMENT_EXTENSIONS = ["pdf", "ppt", "pptx", "doc", "docx", "xls", "xlsx", "png", "jpg", "jpeg", "webp"] as const

const LEVEL_GUIDE = [
  ["初心者向け", "宇宙にこれまで関わってきていなかった層"],
  ["中級者向け", "宇宙は好きだけどあまりイベント等には行ったことが無かった層"],
  ["上級者向け", "宇宙が好きで仕事や研究などで関わっている層"],
  ["中級者以上向け", "中級者から上級者まで幅広く対象とする場合"],
  ["全レベル", "誰でも参加・理解できる内容"],
] as const

export function LibraryForm() {
  const { isSubmitting, isSuccess, error, run } = useSubmit()
  const [docType, setDocType] = useState("")
  const [category, setCategory] = useState("")
  const [file, setFile] = useState<File | null>(null)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    run(async () => {
      if (!file) throw new UserFacingError("格納する資料ファイルを選択してください。")
      validateFile(file, DOCUMENT_EXTENSIONS)

      const data = formToObject(form)
      if (data.documentType === "その他") data.documentType = `その他: ${data.documentTypeOther}`
      if (data.category === "その他") data.category = `その他: ${data.categoryOther}`

      data.fileUrl = await uploadToStorage("library", file)
      await postToGas(GAS_ENDPOINTS.library, data)
    })
  }

  if (isSuccess) {
    return (
      <SuccessPanel title="アップロードが完了しました">
        資料の格納を受け付けました。Libraryへの反映まで今しばらくお待ちください。
      </SuccessPanel>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={formClass}>
      <FormSection title="資料の情報">
        <TextField name="companyName" label="企業・団体名" required />
        <TextField name="title" label="資料のタイトル" required />
        <TextAreaField name="description" label="紹介文" required hint="資料の紹介文を100文字以内でお書きください。" maxLength={100} rows={3} />

        <div className="space-y-2">
          <ChoiceGroup name="documentType" label="資料の種類" options={DOCUMENT_TYPES} required onChange={setDocType} />
          {docType === "その他" && (
            <Input name="documentTypeOther" required aria-label="その他の種類" placeholder="その他の種類を入力" className="bg-secondary/50 h-11" />
          )}
        </div>

        <ChoiceGroup
          name="targetLevel"
          label="対象レベル"
          options={TARGET_LEVELS}
          required
          columns={3}
          hint={
            <dl className="bg-secondary/20 p-3 rounded-lg border border-border/50 space-y-1">
              {LEVEL_GUIDE.map(([level, desc]) => (
                <div key={level} className="flex flex-col sm:flex-row sm:gap-2">
                  <dt className="font-semibold text-foreground/80 shrink-0">{level}：</dt>
                  <dd>{desc}</dd>
                </div>
              ))}
            </dl>
          }
        />

        <div className="space-y-2">
          <ChoiceGroup name="category" label="カテゴリー" options={CATEGORIES} required onChange={setCategory} />
          {category === "その他" && (
            <Input name="categoryOther" required aria-label="その他のカテゴリー" placeholder="その他のカテゴリーを入力" className="bg-secondary/50 h-11" />
          )}
        </div>
      </FormSection>

      <FormSection title="ファイル">
        <FileDrop
          name="fileData"
          label="格納する資料"
          required
          hint="PDF・PowerPoint・Word・Excel・画像に対応しています。"
          accept={DOCUMENT_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
          file={file}
          onFileChange={setFile}
        />
      </FormSection>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <FormError message={error} />
        <SubmitButton isSubmitting={isSubmitting} submittingLabel="アップロード中...">資料を格納する</SubmitButton>
      </div>
    </form>
  )
}
