"use client"

import { ClipboardCheck } from "lucide-react"
import { FormError, FormSection, SubmitButton, SuccessPanel, TextAreaField, TextField, formClass } from "@/components/form/fields"
import { useSubmit } from "@/hooks/use-submit"
import { GOOGLE_FORMS } from "@/lib/config"
import { formToObject, postToGoogleForm } from "@/lib/submit"

const { action, entries } = GOOGLE_FORMS.survey

export function SurveyForm() {
  const { isSubmitting, isSuccess, error, run } = useSubmit()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    run(async () => {
      const data = formToObject(form)
      await postToGoogleForm(action, {
        [entries.companyName]: data.companyName,
        [entries.purpose]: data.purpose ?? "",
        [entries.personalData]: data.personalData,
        [entries.dataHandling]: data.dataHandling ?? "",
      })
    })
  }

  if (isSuccess) {
    return (
      <SuccessPanel unverified>
        内容の確認依頼を受け付けました。Cosmo Base運営にて内容を確認後、ご連絡いたします。
      </SuccessPanel>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={formClass}>
      <FormSection title="調査の内容">
        <TextField name="companyName" label="企業・団体名" required placeholder="株式会社 宇宙開発" />
        <TextAreaField name="purpose" label="アンケートの目的" placeholder="新規サービス開発のためのニーズ調査など" />
        <TextAreaField name="personalData" label="収集する個人情報" required placeholder="氏名、メールアドレス、所属、年齢など" />
        <TextAreaField
          name="dataHandling"
          label="個人情報の取り扱い"
          hint="外部サービス（Googleフォーム等）を利用する場合はその旨と、データの保管期限・利用目的の明示内容をお書きください。"
          rows={5}
          placeholder="回答データは統計的に処理し、個人の特定ができない形で活用します。調査終了後にデータは破棄します。"
        />
      </FormSection>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <FormError message={error} />
        <SubmitButton isSubmitting={isSubmitting}>
          <ClipboardCheck className="w-5 h-5" />
          確認依頼を送信する
        </SubmitButton>
      </div>
    </form>
  )
}
