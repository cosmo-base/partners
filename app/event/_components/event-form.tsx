"use client"

import { useEffect, useState } from "react"
import { CalendarClock, MapPin, Monitor } from "lucide-react"
import { Input } from "@/components/ui/input"
import { ChoiceGroup, ChoiceOption, FormError, FormSection, SubmitButton, SuccessPanel, TextAreaField, TextField, formClass } from "@/components/form/fields"
import { useSubmit } from "@/hooks/use-submit"
import { GAS_ENDPOINTS } from "@/lib/config"
import { UserFacingError, formToObject, postToGas } from "@/lib/submit"

const SPEAK_TYPES = ["企業・団体紹介", "主催・共催・協賛イベント紹介", "特別登壇機会の提供", "その他"] as const

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// オンライン（毎週水曜）の候補日を何か月先まで出すか
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const ONLINE_MONTHS_AHEAD = 2
// 開催しない水曜日（"M/D" 形式）
const ONLINE_EXCLUDE = ["12/31", "1/1", "4/15"]

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// リアルイベントの手動追加リスト
// date（YYYY-MM-DD）の当日を過ぎると自動で表示されなくなる。
// 曜日・時刻の表示は date から自動生成されるので、time には開始時刻のみ書く。
// 例：{ id: "real-01", name: "宇宙ビジネス交流会 in 東京", date: "2027-04-10", time: "18:00〜", location: "東京都港区" },
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const REAL_EVENTS: { id: string; name: string; date: string; time: string; location: string }[] = []

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"]
const formatDate = (d: Date) => `${d.getMonth() + 1}月${d.getDate()}日(${WEEKDAYS[d.getDay()]})`

function getOnlineDates(today: Date): string[] {
  const end = new Date(today)
  end.setMonth(end.getMonth() + ONLINE_MONTHS_AHEAD)

  const current = new Date(today)
  current.setDate(current.getDate() + ((3 - current.getDay() + 7) % 7)) // 次の水曜（当日が水曜なら当日）

  const dates: string[] = []
  while (current <= end) {
    if (!ONLINE_EXCLUDE.includes(`${current.getMonth() + 1}/${current.getDate()}`)) dates.push(formatDate(current))
    current.setDate(current.getDate() + 7)
  }
  return dates
}

export function EventForm() {
  const { isSubmitting, isSuccess, error, run } = useSubmit()
  const [speakType, setSpeakType] = useState("")

  // 日付は閲覧時点で計算する（静的書き出し時の日付で固定されないように）
  const [schedule, setSchedule] = useState<{ online: string[]; real: typeof REAL_EVENTS } | null>(null)
  useEffect(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    setSchedule({
      online: getOnlineDates(today),
      real: REAL_EVENTS.filter((ev) => new Date(`${ev.date}T23:59:59`) >= today),
    })
  }, [])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    run(async () => {
      const dates = new FormData(form).getAll("dates").map(String)
      if (dates.length === 0) throw new UserFacingError("希望する日程を1つ以上選択してください。")

      const data = formToObject(form)
      data.dates = dates.join(", ")
      if (data.speakType === "その他") data.speakType = `その他: ${data.speakTypeOther}`

      await postToGas(GAS_ENDPOINTS.event, data)
    })
  }

  if (isSuccess) {
    return <SuccessPanel>登壇のお申し込みを受け付けました。担当者からの連絡をお待ちください。</SuccessPanel>
  }

  return (
    <form onSubmit={handleSubmit} className={formClass}>
      <FormSection title="登壇内容">
        <TextField name="companyName" label="企業・団体名" required />
        <div className="space-y-2">
          <ChoiceGroup name="speakType" label="登壇の種類" options={SPEAK_TYPES} required onChange={setSpeakType} />
          {speakType === "その他" && (
            <Input name="speakTypeOther" required aria-label="その他の内容" placeholder="その他の内容を入力" className="bg-secondary/50 h-11" />
          )}
        </div>
        <TextAreaField name="content" label="内容" required placeholder="話す内容の概要をご記入ください" />
      </FormSection>

      <FormSection title="希望日程" icon={<CalendarClock className="w-5 h-5 text-primary" />}>
        <p className="text-sm text-muted-foreground -mt-2">複数選択できます。</p>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-primary">
            <Monitor className="w-5 h-5" />
            <h3 className="font-bold">オンライン登壇（Cosmo Baseで宇宙知っトク）</h3>
          </div>
          <p className="text-xs text-muted-foreground">毎週水曜開催 ／ 場所：Discord ／ 形式：ライトニングトーク・対談等</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 min-h-12">
            {schedule?.online.map((date) => (
              <ChoiceOption key={date} type="checkbox" name="dates" value={`オンライン:${date}`} className="p-2.5">
                {date}
              </ChoiceOption>
            ))}
          </div>
        </div>

        {schedule && schedule.real.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-border/50">
            <div className="flex items-center gap-2 text-accent">
              <MapPin className="w-5 h-5" />
              <h3 className="font-bold">リアルイベント登壇・ブース出展</h3>
            </div>
            <div className="space-y-2">
              {schedule.real.map((ev) => (
                <ChoiceOption key={ev.id} type="checkbox" name="dates" value={`リアル:${ev.name}(${ev.date})`} className="p-4">
                  <span className="block font-bold">{ev.name}</span>
                  <span className="block text-xs text-muted-foreground mt-1">
                    {formatDate(new Date(`${ev.date}T00:00:00`))} {ev.time} ＠ {ev.location}
                  </span>
                </ChoiceOption>
              ))}
            </div>
          </div>
        )}

        <ChoiceOption type="checkbox" name="dates" value="それ以降・別途調整" className="bg-secondary/20">
          <span className="font-medium">上記以外・それ以降の日程を希望</span>
        </ChoiceOption>
      </FormSection>

      <div className="space-y-4 pt-6 border-t border-border/50">
        <FormError message={error} />
        <SubmitButton isSubmitting={isSubmitting}>登壇を申し込む</SubmitButton>
      </div>
    </form>
  )
}
