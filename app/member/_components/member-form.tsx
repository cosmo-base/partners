"use client"

import { Send } from "lucide-react"
import { FormError, FormSection, SubmitButton, SuccessPanel, TextField, formClass } from "@/components/form/fields"
import { useSubmit } from "@/hooks/use-submit"
import { GOOGLE_FORMS } from "@/lib/config"
import { formToObject, postToGoogleForm } from "@/lib/submit"

const { action, entries } = GOOGLE_FORMS.member

export function MemberForm() {
  const { isSubmitting, isSuccess, error, run } = useSubmit()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    run(async () => {
      const data = formToObject(form)
      await postToGoogleForm(action, {
        [entries.groupName]: data.groupName,
        [entries.discord]: data.discord,
      })
    })
  }

  if (isSuccess) {
    return (
      <SuccessPanel title="申請を受け付けました" unverified>
        ご入力ありがとうございます。内容を確認のうえ、記載いただいたDiscordアカウントへパートナー限定チャンネルの招待をお送りします。
        <br />
        <span className="text-sm">複数名を申請する場合は、このページを再読み込みしてお一人ずつ送信してください。</span>
      </SuccessPanel>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={formClass}>
      <FormSection title="申請者情報">
        <TextField name="groupName" label="企業・団体名" required placeholder="宇宙研究会" />
        <TextField
          name="discord"
          label="Discordのユーザー名"
          required
          placeholder="cosmo_partner"
          hint="Discordの「プロフィール」に表示されるユーザー名（表示名ではありません）をご記入ください。"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </FormSection>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <FormError message={error} />
        <SubmitButton isSubmitting={isSubmitting}>
          <Send className="w-5 h-5" />
          申請を送信する
        </SubmitButton>
      </div>
    </form>
  )
}
