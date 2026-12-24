"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { AlertTriangle, ArrowLeft, CalendarPlus, CheckCircle2, Circle, Clock, Loader2, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fetchPartnerLogs, postAction, type AdminAction } from "@/lib/admin/api"
import {
  ACTIVE_STAGES, CHECKLISTS, CHECK_LABELS, INTERNAL_CHECKS, POSTPONE_ALERT, PUBLISH_STEPS, REVIEW_RESULTS, STAGES, SUPERVISOR_LIMIT,
  addDays, addMonths, formatJa, isOn, parseDate, toISODate, todayISO, type LogEntry, type Partner,
} from "@/lib/admin/model"
import { additionalInfoMail, approvalMail, rejectionMail, reminderMail, type MailTemplate } from "@/lib/admin/templates"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { PublishTools } from "./publish-panel"
import { JumpTo, OpenAllButton, SectionsProvider, type SectionId } from "./sections"
import { useEdits } from "./use-edits"
import { AnnouncementPanel } from "./announcement-panel"
import { PartnerForms, useFormResponses } from "./form-responses"
import { CheckRow, CopyButton, Panel, StageBadge, StatusSelect, Tag, inputClass } from "./ui"

export function PartnerDetail() {
  const name = useSearchParams().get("name") ?? ""
  const { partners } = useAdmin()
  const partner = partners.find((p) => p.name === name)

  if (!partner) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-muted-foreground">「{name || "（未指定）"}」が管理シートに見つかりません。</p>
        <Button asChild variant="outline">
          <Link href="/admin/">ダッシュボードに戻る</Link>
        </Button>
      </div>
    )
  }
  return <Detail key={partner.name} p={partner} />
}

function Detail({ p }: { p: Partner }) {
  return (
    <SectionsProvider stage={p.stage}>
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link href="/admin/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> ダッシュボード
        </Link>
        <OpenAllButton />
      </div>

      <HeaderPanel p={p} />
      <Stepper p={p} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-5 min-w-0">
          <NextAction p={p} />
          <PartnerForms p={p} />
          <AnnouncementPanel p={p} />
          <PublishTools p={p} />
          <PublishChecks p={p} />
          <Checklists p={p} />
          <Mails p={p} />
        </div>
        <div className="space-y-5 min-w-0">
          <Deadlines p={p} />
          <ProgressEditor p={p} />
          <SalesFields p={p} />
          <History p={p} />
        </div>
      </div>
    </div>
    </SectionsProvider>
  )
}

/* ─────────── 見出し：連絡状況・担当者 ─────────── */

function HeaderPanel({ p }: { p: Partner }) {
  const { run, saving, data } = useAdmin()
  const [owner, setOwner] = useState(p.owner)
  useEffect(() => setOwner(p.owner), [p.owner])

  return (
    <Panel>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex-1 min-w-60">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <StageBadge stage={p.stage} />
            {p.needsSupervisor && p.ownerIndex && (
              <Tag tone="sky">
                <ShieldCheck className="w-3 h-3" /> {p.owner}さんの{p.ownerIndex}団体目：上長確認が必要
              </Tag>
            )}
            {p.overdue && <Tag tone="danger">期限超過</Tag>}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold break-all">{p.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            申請日 {formatJa(p.appliedAt)} ／ 締結日 {formatJa(p.signDate)} ／ 公表予定日 {formatJa(p.plannedPublish)}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="text-sm space-y-1">
            <span className="text-muted-foreground text-xs">連絡状況（営業リスト）</span>
            <StatusSelect
              className="w-36"
              label="連絡状況"
              value={p.status}
              options={data?.statusOptions ?? []}
              notes={data?.statusNotes}
              allowEmpty={!p.status}
              disabled={saving || !p.raw.sales}
              onChange={(v) => v && run({ action: "setStatus", name: p.name, status: v }).catch(() => {})}
            />
          </div>
          <form
            className="text-sm space-y-1"
            onSubmit={(e) => {
              e.preventDefault()
              run({ action: "setOwner", name: p.name, owner }).catch(() => {})
            }}
          >
            <span className="block text-muted-foreground text-xs">担当者（連絡担当者）</span>
            <div className="flex gap-1">
              <input className={cn(inputClass, "w-32")} value={owner} onChange={(e) => setOwner(e.target.value)} />
              <Button type="submit" size="sm" variant="outline" className="h-9" disabled={saving || owner === p.owner}>
                保存
              </Button>
            </div>
          </form>
        </div>
      </div>
      {!p.raw.sales && <p className="mt-3 text-xs text-cream">この団体は営業リストにありません。連絡状況を変えるには、先に営業リストへ追加してください。</p>}
    </Panel>
  )
}

/* ─────────── 工程 ─────────── */

function Stepper({ p }: { p: Partner }) {
  const current = STAGES[p.stage].order
  return (
    <ol className="grid grid-cols-3 sm:grid-cols-6 gap-2">
      {ACTIVE_STAGES.map((s) => {
        const o = STAGES[s].order
        const done = p.stage === "done" || (ACTIVE_STAGES.includes(p.stage) && o < current)
        const active = s === p.stage
        return (
          <li
            key={s}
            className={cn(
              "rounded-lg border px-3 py-2 text-xs",
              active ? "border-primary bg-primary/10 text-foreground font-bold" : done ? "border-border text-muted-foreground" : "border-border/50 text-muted-foreground/60",
            )}
          >
            <span className="flex items-center gap-1.5">
              {done ? <CheckCircle2 className="w-3.5 h-3.5 text-primary" /> : <Circle className={cn("w-3.5 h-3.5", active && "text-primary")} />}
              {STAGES[s].label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/* ─────────── 次にやること（工程ごとの操作） ─────────── */

function NextAction({ p }: { p: Partner }) {
  const { run, saving } = useAdmin()
  const today = todayISO()
  const go = (actions: AdminAction | AdminAction[]) => run(actions).catch(() => {})
  const prog = (fields: Record<string, string | number>, label: string): AdminAction => ({ action: "setProgress", name: p.name, fields, label })

  const supervisorCheck = (field: "審査_上長確認" | "原稿_上長確認", label: string) =>
    p.needsSupervisor ? (
      <div className="rounded-lg border border-primary/30 bg-primary/5">
        <CheckRow
          checked={isOn(p.progress[field])}
          disabled={saving}
          onChange={(v) => go({ action: "setProgress", name: p.name, fields: { [field]: v ? "TRUE" : "" }, label })}
          hint={`${p.owner}さんの${p.ownerIndex}団体目のため必要です（担当${SUPERVISOR_LIMIT}団体目まで）`}
        >
          上長確認を受けた
        </CheckRow>
      </div>
    ) : (
      <p className="text-xs text-muted-foreground">
        {p.owner ? `${p.owner}さんは${SUPERVISOR_LIMIT}団体を超えているため、担当者の判断で進めてよい工程です。` : "担当者が未設定です。担当者を設定すると、上長確認が必要かを判定します。"}
        個別事情があるときは団体数に関係なく相談してください。
      </p>
    )
  const supervisorOk = (field: "審査_上長確認" | "原稿_上長確認") => !p.needsSupervisor || isOn(p.progress[field])

  let body: ReactNode = null
  switch (p.stage) {
    case "sales":
      body = <ReceiveApplication p={p} />
      break

    case "intake":
      body = (
        <>
          <Steps
            items={[
              { text: "基本情報（団体名・連絡先・紹介文・URL・ロゴ）を確認する", to: "forms", open: "申請の回答を見る" },
              "過去1年以内に活動しているかを確認する",
              { text: "不足があれば「追加情報の確認」メールで連絡し、もう一度申請してもらう", to: "mails", open: "メールの文面を開く" },
              "管理シートに登録する",
            ]}
          />
          <p className="text-xs text-muted-foreground">重複申請は既存の記録と照合してください。連絡先・ロゴは必要な人にだけ共有し、個人のPCに保存しないこと。</p>
          <Button disabled={saving} onClick={() => go([prog({ 受付完了日: today }, "受付を完了"), ...(p.status !== "申請" ? [{ action: "setStatus", name: p.name, status: "申請" } as AdminAction] : [])])}>
            受付を完了して審査へ
          </Button>
        </>
      )
      break

    case "review":
      body = (
        <>
          <div className="rounded-lg bg-secondary/40 p-3 text-xs text-muted-foreground space-y-1">
            <p>・活動実績：過去1年以内に活動しているか（活動記録・SNSなど）</p>
            <p>・情報の十分性：必要な情報がそろっているか</p>
            <p>・個別事情（新設団体・活動休止中など）は上長に相談</p>
            <p>・長引くときは途中経過を相手に連絡する</p>
          </div>
          <JumpTo to="forms">申請の回答を見る</JumpTo>
          {p.reviewResult === "情報不足" && (
            <p className="text-sm text-cream">情報不足で再申請待ちです。再申請を受けたら、もう一度判断してください。</p>
          )}
          {supervisorCheck("審査_上長確認", "審査の上長確認")}
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={saving || !supervisorOk("審査_上長確認")}
              onClick={() => go([prog({ 審査結果: "承認", 審査日: today }, "審査：承認"), { action: "setStatus", name: p.name, status: "締結" }])}
            >
              承認する（締結）
            </Button>
            <Button variant="outline" disabled={saving} onClick={() => go(prog({ 審査結果: "情報不足" }, "審査：情報不足"))}>
              情報不足（再申請を依頼）
            </Button>
            <Button
              variant="outline"
              className="border-destructive/50 text-destructive hover:bg-destructive/10"
              disabled={saving || !supervisorOk("審査_上長確認")}
              onClick={() => {
                if (confirm(`「${p.name}」を不承認にします。よろしいですか？`)) go(prog({ 審査結果: "不承認", 審査日: today }, "審査：不承認"))
              }}
            >
              不承認
            </Button>
          </div>
          {!supervisorOk("審査_上長確認") && <p className="text-xs text-cream">承認・不承認の前に上長確認が必要です。</p>}
          <p className="text-xs text-muted-foreground">承認すると、連絡状況が「締結」になり、締結日に申請日が入ります（あとから「日付・進捗の記録」で直せます）。情報公開タブにも団体を追加します。</p>
        </>
      )
      break

    case "contract":
      body = <ContractStep p={p} />
      break

    case "production":
      body = (
        <>
          <Steps
            items={[
              { text: "団体フォルダと締結画像①②（横長・縦長）を作る", to: "announce", open: "「締結の確認・投稿文」を開く" },
              "同じ欄で、締結日・公表日・Discord 招待リンクを入れて下書きを作り、文章を直す",
              "Google ドキュメントにして、誤字・リンク・日付・画像を確認する",
              "上長に確認してもらう（担当5団体目まで）",
              { text: "ドキュメントを PDF にして、「承認通知・原稿確認依頼」メールで先方に送る", to: "mails", open: "メールの文面を開く" },
            ]}
          />
          <InternalChecks p={p} columns={["画像作成", "投稿文作成&送付"]} />
          {supervisorCheck("原稿_上長確認", "原稿の上長確認")}
          <Button
            disabled={saving || !supervisorOk("原稿_上長確認")}
            onClick={() =>
              go([
                prog({ 原稿送付日: today }, "確認用PDFを送付"),
                { action: "setCheck", name: p.name, column: "投稿文作成&送付", value: true },
              ])
            }
          >
            確認用PDFを先方に送った
          </Button>
        </>
      )
      break

    case "proof":
      body = <ProofStep p={p} supervisor={supervisorCheck("原稿_上長確認", "修正版の上長確認")} />
      break

    case "publish":
      body = (
        <>
          <p className="text-sm text-muted-foreground">
            公表予定日：<span className="text-foreground font-bold">{formatJa(p.plannedPublish)}</span>。HP・noteを先に公開し、SNSに記事URLを載せます。すべて同じ日に公表します。
          </p>
          <Steps
            items={[
              { text: "公表の前に、内容の最終チェックをする", to: "checklist", open: "チェックリストを開く" },
              { text: "note → パートナー一覧 → 画像 → SNS の順に公開する", to: "publish", open: "「公表の作業」を開く" },
              { text: "SNS に載せる文章をコピーする", to: "announce", open: "投稿文を開く" },
              { text: "公開したものにチェックを入れる", to: "checks", open: "「公開のチェック」を開く" },
              "表示とリンクを確認して、下のボタンを押す",
            ]}
          />
          <Button
            disabled={saving}
            onClick={() => {
              if (confirm("表示とリンクを確認し、連絡状況を「公開」にします。よろしいですか？")) go({ action: "setStatus", name: p.name, status: "公開" })
            }}
          >
            表示を確認した：連絡状況を「公開」にする
          </Button>
        </>
      )
      break

    case "done":
      body = <p className="text-sm text-muted-foreground">公開済みです。公開後に誤表記を見つけたら、速やかに訂正し相手に連絡してください。</p>
      break
    case "rejected":
      body = <p className="text-sm text-muted-foreground">不承認として記録しています。不承認メールを送ったら、対応履歴に残してください。 <JumpTo to="mails">メールの文面を開く</JumpTo></p>
      break
    case "declined":
      body = <p className="text-sm text-muted-foreground">締結見送りです。再度やり取りが始まったら連絡状況を変更してください。</p>
      break
  }

  return (
    <Panel title={<>次にやること<span className="text-xs font-normal text-muted-foreground">{STAGES[p.stage].label} {STAGES[p.stage].page ? `（マニュアル ${STAGES[p.stage].page}）` : ""}</span></>}>
      <div className="space-y-4">{body}</div>
    </Panel>
  )
}

/** 手順。使う欄があるものは、そこを開くボタンを付ける */
function Steps({ items }: { items: (string | { text: string; to: SectionId; open: string })[] }) {
  return (
    <ol className="space-y-1.5 text-sm">
      {items.map((t, i) => (
        <li key={typeof t === "string" ? t : t.text} className="flex gap-2">
          <span className="shrink-0 w-5 h-5 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center">{i + 1}</span>
          <span className="leading-relaxed">
            {typeof t === "string" ? t : <>{t.text} <JumpTo to={t.to}>{t.open}</JumpTo></>}
          </span>
        </li>
      ))}
    </ol>
  )
}

function ReceiveApplication({ p }: { p: Partner }) {
  const { run, saving } = useAdmin()
  const [date, setDate] = useState(todayISO())
  return (
    <>
      <p className="text-sm text-muted-foreground">
        申請はまだ受けていません（連絡状況：{p.status || "空欄"}）。申請通知メールが届いたら、申請日を入れて受付を始めます。
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm space-y-1">
          <span className="block text-xs text-muted-foreground">申請日</span>
          <input type="date" className={cn(inputClass, "w-44")} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <Button
          disabled={saving || !date}
          onClick={() =>
            run([
              { action: "setProgress", name: p.name, fields: { 申請日: date }, label: "申請を受け付けた" },
              { action: "setStatus", name: p.name, status: "申請" },
            ]).catch(() => {})
          }
        >
          申請を受け付けた
        </Button>
      </div>
    </>
  )
}

function ContractStep({ p }: { p: Partner }) {
  const { run, saving } = useAdmin()
  const applied = parseDate(p.appliedAt)
  const limit = applied ? toISODate(addMonths(applied, 1)) : ""
  const [planned, setPlanned] = useState(p.plannedPublish || limit)
  const over = !!(limit && planned && planned > limit)
  return (
    <>
      <p className="text-sm">
        締結を連絡し、公表日を提案します。先に原稿と画像を作っておくと、「承認通知・原稿確認依頼」メール（PDF 添付）1通でまとめて連絡できます。
      </p>
      <div className="flex flex-wrap gap-2">
        <JumpTo to="announce">原稿と画像を作る</JumpTo>
        <JumpTo to="mails">メールの文面を開く</JumpTo>
      </div>
      <p className="text-xs text-muted-foreground">送る前に、次の内容が入っているか確認してください。</p>
      <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <li>・締結日（{formatJa(p.signDate || p.appliedAt, false)}）</li>
        <li>・Discord：団体ごとの個別招待URL</li>
        <li>・Ohsumi：概要と案内URL（利用希望はOhsumi担当へ）</li>
        <li>・公表日の提案（申請から1カ月以内）</li>
        <li>・原稿確認：HP・noteの原稿とSNSの文章・画像を、添付のPDFで依頼</li>
        <li>・特典：宣伝権・CBLへの格納・Ohsumi利用権</li>
        <li>・相互の取り決め：新コンテンツ告知への協力</li>
        <li>・契約書は取り交わさない</li>
      </ul>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm space-y-1">
          <span className="block text-xs text-muted-foreground">提案する公表予定日{limit && `（目安：${formatJa(limit, false)}まで）`}</span>
          <input type="date" className={cn(inputClass, "w-44")} value={planned} onChange={(e) => setPlanned(e.target.value)} />
        </label>
        <Button
          disabled={saving || !planned}
          onClick={() =>
            run({ action: "setProgress", name: p.name, fields: { 締結連絡日: todayISO(), 公表予定日: planned }, label: "締結を連絡" }).catch(() => {})
          }
        >
          承認メールを送った
        </Button>
      </div>
      {over && <p className="text-xs text-cream">申請から1カ月を超えています。相手団体と調整のうえ設定してください。</p>}
    </>
  )
}

function ProofStep({ p, supervisor }: { p: Partner; supervisor: ReactNode }) {
  const { run, saving } = useAdmin()
  const planned = parseDate(p.plannedPublish)
  const cutoff = planned ? `${formatJa(addDays(planned, -1))} 18:00` : "—"
  return (
    <>
      <p className="text-sm">
        原稿（HP・note）とSNSの投稿文・画像の承認待ちです。確認期限は <span className="font-bold text-cream">{cutoff}</span>（公表予定日の前日18:00）。
      </p>
      <details className="rounded-lg bg-secondary/40 p-3 text-sm">
        <summary className="cursor-pointer font-medium">修正依頼が届いたとき</summary>
        <div className="mt-3 space-y-3">
          <Steps
            items={[
              "修正内容と該当箇所を確認する",
              { text: "ドキュメントを読み込んで画面で直し、「ドキュメントに保存」を押す。ほかの投稿文・画像にも同じ誤りがないか確認する", to: "announce", open: "「締結の確認・投稿文」を開く" },
              "上長に確認してもらう（担当5団体目まで）",
              "PDF を出し直して、修正版を先方に送る",
            ]}
          />
          {supervisor}
          <Button
            size="sm"
            variant="outline"
            disabled={saving}
            onClick={() => run({ action: "addNote", name: p.name, kind: "修正対応", detail: "修正版を先方に送付" }).catch(() => {})}
          >
            修正版を送ったことを履歴に残す
          </Button>
        </div>
      </details>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={saving}
          onClick={() =>
            run([
              { action: "setProgress", name: p.name, fields: { 原稿承認日: todayISO() }, label: "原稿の承認を受領" },
              { action: "setCheck", name: p.name, column: "投稿文承認", value: true },
            ]).catch(() => {})
          }
        >
          承認の返信を受け取った
        </Button>
        <PostponeButton p={p} />
      </div>
      <p className="text-xs text-muted-foreground">
        期限までに承認がないときは公表せず、公表予定日を1日ずつ延ばします。初回の延期時に催促メールを送り、延期が{POSTPONE_ALERT}日続いたら上長に相談します。延期しても全媒体を同じ日に公表する原則は変えません。
      </p>
    </>
  )
}

function PostponeButton({ p }: { p: Partner }) {
  const { run, saving } = useAdmin()
  return (
    <Button
      variant="outline"
      disabled={saving || !p.plannedPublish}
      onClick={() => {
        if (confirm(`公表予定日を ${formatJa(p.plannedPublish, false)} から1日延ばします。よろしいですか？`)) run({ action: "postpone", name: p.name }).catch(() => {})
      }}
    >
      <CalendarPlus className="w-4 h-4" /> 公表日を1日延ばす
      {p.postponeCount > 0 && <span className="text-xs text-cream">（現在{p.postponeCount}回）</span>}
    </Button>
  )
}

/* ─────────── 情報公開タブのチェック ─────────── */

/**
 * 情報公開タブのチェックは、押したらすぐ画面に出し、保存は裏で1つずつ順に送る（一覧の読み直しを待たない）。
 * 画面だけの状態（団体名 → { 列: 値 }）は、一覧の値が追いついたら消す。保存できなければ一覧の値に戻す
 */
const publishCheckStore = {
  overrides: new Map<string, Record<string, boolean>>(),
  listeners: new Set<() => void>(),
  chain: Promise.resolve(),
  version: 0,
  emit() {
    this.version++
    this.listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    publishCheckStore.listeners.add(l)
    return () => publishCheckStore.listeners.delete(l)
  },
}

function usePublishChecks(p: Partner) {
  const { setNotice } = useAdmin()
  useSyncExternalStore(publishCheckStore.subscribe, () => publishCheckStore.version, () => 0)
  const server = p.raw.publish?.checks ?? {}
  const override = publishCheckStore.overrides.get(p.name) ?? {}
  // 一覧の値が追いついた列は、画面だけの状態から外す
  useEffect(() => {
    const o = publishCheckStore.overrides.get(p.name)
    if (!o) return
    const left = Object.fromEntries(Object.entries(o).filter(([c, v]) => !!server[c] !== v))
    if (Object.keys(left).length === Object.keys(o).length) return
    if (Object.keys(left).length) publishCheckStore.overrides.set(p.name, left)
    else publishCheckStore.overrides.delete(p.name)
    publishCheckStore.emit()
  })
  const checks: Record<string, boolean> = { ...server, ...override }
  const toggle = (column: string, value: boolean) => {
    const name = p.name
    publishCheckStore.overrides.set(name, { ...(publishCheckStore.overrides.get(name) ?? {}), [column]: value })
    publishCheckStore.emit()
    publishCheckStore.chain = publishCheckStore.chain.then(() =>
      postAction({ action: "setCheck", name, column, value }).then(
        () => undefined,
        (e) => {
          // この列を最後に押した値のままなら、一覧の値に戻す
          const o = publishCheckStore.overrides.get(name)
          if (o && o[column] === value) {
            delete o[column]
            if (!Object.keys(o).length) publishCheckStore.overrides.delete(name)
            publishCheckStore.emit()
          }
          setNotice({ kind: "error", text: `チェックを保存できませんでした（${column}）：${e instanceof Error ? e.message : String(e)}` })
        },
      ),
    )
  }
  return { checks, toggle, pending: Object.keys(override).length > 0 }
}

function InternalChecks({ p, columns }: { p: Partner; columns: readonly string[] }) {
  const { data } = useAdmin()
  const { checks, toggle } = usePublishChecks(p)
  const available = data?.publishChecks ?? []
  return (
    <div className="rounded-lg border border-border/60 -mx-1">
      {columns
        .filter((c) => available.includes(c))
        .map((c) => (
          <CheckRow key={c} checked={!!checks[c]} onChange={(v) => toggle(c, v)}>
            {CHECK_LABELS[c] ?? c}
          </CheckRow>
        ))}
    </div>
  )
}

function PublishChecks({ p }: { p: Partner }) {
  const { data } = useAdmin()
  const { checks, toggle, pending } = usePublishChecks(p)
  const available = data?.publishChecks ?? []
  if (!p.raw.publish && !["contract", "production", "proof", "publish", "done"].includes(p.stage)) return null
  const externalDone = PUBLISH_STEPS.flatMap((s) => s.columns).filter((c) => available.includes(c))
  const doneCount = externalDone.filter((c) => checks[c]).length

  return (
    <Panel
      section="checks"
      title="公開のチェック（情報公開タブ）"
      aside={<span className="text-xs text-muted-foreground">外部公開 {doneCount}/{externalDone.length}</span>}
    >
      {!p.raw.publish && !pending && <p className="text-xs text-cream mb-3">情報公開タブにまだ行がありません。チェックを入れると行を追加します。</p>}
      <h3 className="text-xs font-bold text-muted-foreground mb-1">内部手続き</h3>
      <div className="grid sm:grid-cols-3 -mx-1 mb-4">
        {INTERNAL_CHECKS.filter((c) => available.includes(c)).map((c) => (
          <CheckRow key={c} checked={!!checks[c]} onChange={(v) => toggle(c, v)}>
            {CHECK_LABELS[c] ?? c}
          </CheckRow>
        ))}
      </div>
      <h3 className="text-xs font-bold text-muted-foreground mb-1">公表当日の作業（この順に進める・すべて同じ日に）</h3>
      <ol className="space-y-2">
        {PUBLISH_STEPS.map((step, i) => (
          <li key={step.label} className="rounded-lg bg-secondary/30 px-3 py-2">
            <p className="text-sm flex items-start gap-2">
              <span className="text-xs font-bold text-primary mt-0.5">{i + 1}</span>
              <span className="flex-1">{step.label}</span>
              <Tag>{step.owner}</Tag>
            </p>
            <div className="flex flex-wrap -mx-3 -mb-1">
              {step.columns
                .filter((c) => available.includes(c))
                .map((c) => (
                  <CheckRow key={c} checked={!!checks[c]} onChange={(v) => toggle(c, v)}>
                    {CHECK_LABELS[c] ?? c}
                  </CheckRow>
                ))}
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

/* ─────────── チェックリスト（p.21・p.24） ─────────── */

/**
 * チェックはすぐ画面に出し、保存は裏で送る（一覧の読み直しを待たない）。
 * 続けて押したときは、送信中のものが終わってから最新の状態をまとめて1回送る
 */
function Checklists({ p }: { p: Partner }) {
  const { setNotice } = useAdmin()
  const [local, setLocal] = useState<Record<string, boolean> | null>(null)
  const sending = useRef(false)
  const queued = useRef<Record<string, boolean> | null>(null)
  const confirmed = useRef<Record<string, boolean>>(p.checklist)
  // 別の団体に移ったら、画面の状態を捨てる
  useEffect(() => {
    setLocal(null)
    queued.current = null
    confirmed.current = p.checklist
  }, [p.name]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = async (state: Record<string, boolean>) => {
    sending.current = true
    try {
      await postAction({ action: "setProgress", name: p.name, fields: { チェック: JSON.stringify(state) }, log: false })
      confirmed.current = state
    } catch (e) {
      // 保存できなかったら、最後に保存できた状態に戻す
      queued.current = null
      setLocal(confirmed.current)
      setNotice({ kind: "error", text: `チェックを保存できませんでした：${e instanceof Error ? e.message : String(e)}` })
    } finally {
      sending.current = false
    }
    const next = queued.current
    queued.current = null
    if (next) send(next)
  }

  if (p.stage === "sales" || p.stage === "declined") return null
  const checklist = local ?? p.checklist
  const toggle = (key: string, v: boolean) => {
    // 初めて押したときは、いまの一覧の状態を「保存済み」とする（失敗したらここに戻す）
    if (!local) confirmed.current = p.checklist
    const next = { ...checklist, [key]: v }
    if (!v) delete next[key]
    setLocal(next)
    if (sending.current) queued.current = next
    else send(next)
  }
  return (
    <Panel section="checklist" title="担当者用チェックリスト" aside={<ChecklistCount p={p} checklist={checklist} />}>
      <div className="grid gap-5 md:grid-cols-2">
        {CHECKLISTS.map((list) => {
          const items = list.items.filter((i) => !i.supervisor || p.needsSupervisor)
          const done = items.filter((i) => checklist[i.key]).length
          return (
            <div key={list.title} className={cn(list.page === "p.21" && "md:col-span-2")}>
              <h3 className="text-sm font-bold mb-1 flex items-center gap-2">
                {list.title}
                <span className="text-xs font-normal text-muted-foreground">
                  {done}/{items.length}
                </span>
              </h3>
              <div className={cn("-mx-3", list.page === "p.21" && "grid md:grid-cols-2")}>
                {items.map((i) => (
                  <CheckRow key={i.key} checked={!!checklist[i.key]} onChange={(v) => toggle(i.key, v)}>
                    {i.label}
                  </CheckRow>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function ChecklistCount({ p, checklist }: { p: Partner; checklist: Record<string, boolean> }) {
  const items = CHECKLISTS.flatMap((l) => l.items).filter((i) => !i.supervisor || p.needsSupervisor)
  return <span className="text-xs text-muted-foreground">{items.filter((i) => checklist[i.key]).length}/{items.length}</span>
}

/* ─────────── メール文面 ─────────── */

function Mails({ p }: { p: Partner }) {
  const [missing, setMissing] = useState("")
  const { byPartner } = useFormResponses()
  // 先方あてのメールは申請の正式名で書く（営業リストが略称でも）
  const official = (byPartner.get(p.name) ?? []).find((r) => r.form === "join")?.name || p.name
  const before = String(p.progress.当初公表予定日 || "")
  const mails: MailTemplate[] = [
    additionalInfoMail(official, missing),
    approvalMail(official, p.signDate || p.appliedAt, p.plannedPublish, String(p.progress["Discord招待リンク"] || "")),
    rejectionMail(official),
    reminderMail(official, String(p.progress.原稿送付日 || ""), before, p.plannedPublish),
  ]
  const suggested = p.reviewResult === "情報不足" || p.stage === "intake" ? "additional" : p.stage === "rejected" ? "rejection" : p.postponeCount > 0 ? "reminder" : ["contract", "production", "proof"].includes(p.stage) ? "approval" : "additional"
  // 選ぶまでは、いまの工程で送るメールを出す（工程が進んだら切り替わる）
  const [picked, setOpen] = useState<string | null>(null)
  const open = picked ?? suggested
  const mail = mails.find((m) => m.key === open)!

  return (
    <Panel section="mails" title="メール文面" aside={<span className="text-xs text-muted-foreground">送信はメールソフトから</span>}>
      <p className="text-xs text-muted-foreground mb-3">文面は例です。状況に合わせて書き換えてください。承認通知・原稿確認依頼は、確認用PDF（「締結の確認・投稿文」で作ったドキュメントをPDFにしたもの）を添付して送ります。</p>
      <div className="flex flex-wrap gap-1 mb-3">
        {mails.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setOpen(m.key)}
            className={cn("px-3 py-1.5 rounded-md text-sm", open === m.key ? "bg-ocean text-star font-bold" : "bg-secondary/50 text-muted-foreground hover:text-foreground")}
          >
            {m.title}
            <span className="text-[10px] ml-1 opacity-70">{m.page}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-cream mb-2">送るとき：{mail.when}</p>
      {mail.key === "additional" && (
        <label className="block text-sm space-y-1 mb-3">
          <span className="text-xs text-muted-foreground">不足している項目（1行に1つ）</span>
          <textarea className={cn(inputClass, "h-20 py-2")} value={missing} onChange={(e) => setMissing(e.target.value)} placeholder="ロゴ画像&#10;活動実績" />
        </label>
      )}
      {mail.key === "reminder" && p.postponeCount === 0 && <p className="text-xs text-muted-foreground mb-2">まだ延期していません。公表日を延ばすと、変更前後の日付が入ります。</p>}
      {mail.key === "approval" && p.needsSupervisor && <p className="text-xs text-primary mb-2">送る前に原稿・PDFの上長確認を得てください（担当5団体目まで）。</p>}
      {mail.key === "rejection" && p.needsSupervisor && <p className="text-xs text-primary mb-2">送る前に上長の確認を得てください（担当5団体目まで）。</p>}
      <div className="rounded-lg border border-border bg-navy/60 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm min-w-0 truncate">
            <span className="text-muted-foreground text-xs mr-2">件名</span>
            {mail.subject}
          </p>
          <CopyButton text={mail.subject} label="件名" />
        </div>
        <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans border-t border-border/60 pt-2">{mail.body}</pre>
        <div className="flex justify-end">
          <CopyButton text={mail.body} label="本文をコピー" />
        </div>
      </div>
      <SentLogButton p={p} title={mail.title} />
    </Panel>
  )
}

function SentLogButton({ p, title }: { p: Partner; title: string }) {
  const { run, saving } = useAdmin()
  return (
    <Button
      variant="outline"
      size="sm"
      className="mt-3"
      disabled={saving}
      onClick={() => run({ action: "addNote", name: p.name, kind: "メール送信", detail: `${title}メールを送付` }).catch(() => {})}
    >
      送ったことを対応履歴に残す
    </Button>
  )
}

/* ─────────── 右列：期限・日付・営業リスト・履歴 ─────────── */

function Deadlines({ p }: { p: Partner }) {
  return (
    <Panel title={<><Clock className="w-4 h-4 text-primary" /> 期限</>}>
      {p.deadlines.length === 0 ? (
        <p className="text-sm text-muted-foreground">この工程に期限はありません。</p>
      ) : (
        <ul className="space-y-2">
          {p.deadlines.map((d) => (
            <li key={d.label} className="flex items-start justify-between gap-3 text-sm">
              <span className="text-muted-foreground">{d.label}</span>
              <span className={cn("shrink-0 font-bold tabular-nums", d.overdue ? "text-destructive" : d.daysLeft <= 3 ? "text-cream" : "")}>
                {d.overdue && <AlertTriangle className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />}
                {d.dueText}
              </span>
            </li>
          ))}
        </ul>
      )}
      {p.postponeCount >= POSTPONE_ALERT && (
        <p className="mt-3 text-sm text-destructive font-bold">延期が{p.postponeCount}日続いています。上長に相談してください。</p>
      )}
    </Panel>
  )
}

const DATE_FIELDS = ["申請日", "受付完了日", "審査日", "締結日", "締結連絡日", "原稿送付日", "原稿承認日", "公表予定日"] as const

function ProgressEditor({ p }: { p: Partner }) {
  const { run, saving } = useAdmin()
  const { values: form, changed, dirty, set, reset, saved } = useEdits({
    ...Object.fromEntries(DATE_FIELDS.map((f) => [f, f === "申請日" ? p.appliedAt : f === "締結日" ? p.signDate : f === "公表予定日" ? p.plannedPublish : String(p.progress[f as keyof typeof p.progress] || "")])),
    審査結果: p.reviewResult,
    メモ: String(p.progress.メモ || ""),
  })

  return (
    <Panel section="progress" title="日付・進捗の記録" aside={dirty && <Tag tone="cream">未保存</Tag>}>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault()
          run({ action: "setProgress", name: p.name, fields: changed, label: "日付・進捗を編集" }).then(() => saved(changed)).catch(() => {})
        }}
      >
        {DATE_FIELDS.map((f) => (
          <label key={f} className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground shrink-0">{f}</span>
            <input type="date" className={cn(inputClass, "w-44")} value={form[f] ?? ""} onChange={(e) => set(f, e.target.value)} />
          </label>
        ))}
        <label className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">審査結果</span>
          <select className={cn(inputClass, "w-44")} value={form.審査結果} onChange={(e) => set("審査結果", e.target.value)}>
            <option value="">未判定</option>
            {REVIEW_RESULTS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm space-y-1">
          <span className="text-muted-foreground">メモ</span>
          <textarea className={cn(inputClass, "h-20 py-2")} value={form.メモ} onChange={(e) => set("メモ", e.target.value)} />
        </label>
        <p className="text-xs text-muted-foreground">
          締結日は営業リスト・情報公開タブの「締結日」に、公表予定日は「公開日」にそろえて書きます。延期回数：{p.postponeCount}回
          {p.progress.当初公表予定日 ? `（当初 ${formatJa(String(p.progress.当初公表予定日), false)}）` : ""}
        </p>
        <div className="flex justify-end gap-2">
          {dirty && (
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              元に戻す
            </Button>
          )}
          <Button type="submit" size="sm" disabled={saving || !dirty}>
            保存
          </Button>
        </div>
      </form>
    </Panel>
  )
}

/**
 * 営業リストの記録。GAS が直せる列（salesColumns）を返すときは入力欄にし、変えた列だけ書き込む。
 * 締結日・公開日は「日付・進捗の記録」で変える（ほかのタブとそろえているため）
 */
function SalesFields({ p }: { p: Partner }) {
  const { data, run, saving } = useAdmin()
  const raw = p.raw.sales?.fields ?? {}
  // 「数」（通し番号）は出さない
  const all = (data?.salesColumns ?? []).filter((c) => !["数", "No", "No.", "番号"].includes(c.key))
  const columns = all.filter((c) => !c.readonly)
  const text = (k: string) => (raw[k] === false || raw[k] == null ? "" : String(raw[k]))
  const { values: form, changed: edited, set, reset, saved } = useEdits(Object.fromEntries(columns.map((c) => [c.key, c.date ? text(c.key).slice(0, 10) : text(c.key)])))
  const changed = columns.filter((c) => c.key in edited)
  // GAS が列を返さない（古い）ときは、これまでどおり記録をすべて出す
  const others: [string, string | boolean][] = all.length
    ? all.filter((c) => c.readonly && text(c.key)).map((c) => [c.key, text(c.key)])
    : Object.entries(raw).filter(([k, v]) => k !== "団体名" && v !== "" && v !== false)

  if (!p.raw.sales) return null
  if (!columns.length) {
    if (!others.length) return null
    return (
      <Panel section="sales" title="営業リストの記録">
        <ReadOnlyFields fields={others} />
      </Panel>
    )
  }
  return (
    <Panel section="sales" title="営業リストの記録" aside={changed.length > 0 && <Tag tone="cream">未保存</Tag>}>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!changed.length) return
          const fields = Object.fromEntries(changed.map((c) => [c.key, form[c.key] ?? ""]))
          run({ action: "setSalesFields", name: p.name, fields }).then(() => saved(fields)).catch(() => {})
        }}
      >
        {columns.map((c) => (
          <div key={c.key} className="text-sm space-y-1">
            <span className={cn("block text-xs", changed.includes(c) ? "text-primary font-bold" : "text-muted-foreground")}>{c.key}</span>
            {c.key === "連絡状況" ? (
              <StatusSelect
                label={c.key}
                value={form[c.key] ?? ""}
                options={data?.statusOptions ?? []}
                notes={data?.statusNotes}
                allowEmpty
                onChange={(v) => set(c.key, v)}
              />
            ) : (
              <input
                type={c.date ? "date" : "text"}
                aria-label={c.key}
                className={inputClass}
                value={form[c.key] ?? ""}
                onChange={(e) => set(c.key, e.target.value)}
              />
            )}
          </div>
        ))}
        {others.length > 0 && (
          <div className="pt-2">
            <p className="text-xs text-muted-foreground mb-1">ここでは変えない列（締結日・公開日は「日付・進捗の記録」で変えます）</p>
            <ReadOnlyFields fields={others} />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          {changed.length > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              元に戻す
            </Button>
          )}
          <Button type="submit" size="sm" disabled={saving || !changed.length}>
            {changed.length ? `保存（${changed.length}項目）` : "保存"}
          </Button>
        </div>
      </form>
    </Panel>
  )
}

function ReadOnlyFields({ fields }: { fields: [string, string | boolean][] }) {
  return (
    <dl className="text-sm space-y-1.5">
      {fields.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3">
          <dt className="text-muted-foreground shrink-0">{k}</dt>
          <dd className="text-right break-all">{String(v)}</dd>
        </div>
      ))}
    </dl>
  )
}

const PARTNER_LOG_LIMIT = 30

function History({ p }: { p: Partner }) {
  const { data, run, saving } = useAdmin()
  const [note, setNote] = useState("")
  // その団体の履歴は開いたときに別に取る（一覧には全体の最新100件しか無いため）。保存後の新しい履歴は一覧の分から足す
  const [fetched, setFetched] = useState<{ name: string; logs: LogEntry[] | null } | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    setFailed(false)
    fetchPartnerLogs(p.name)
      .then((logs) => alive && setFetched({ name: p.name, logs }))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [p.name])
  const loading = !failed && fetched?.name !== p.name
  const recent = (data?.logs ?? []).filter((l) => l.団体名 === p.name)
  const seen = new Set<string>()
  const logs = [...recent, ...(fetched?.name === p.name ? (fetched.logs ?? []) : [])]
    .filter((l) => {
      const key = [l.日時, l.操作, l.内容, l.操作者].join("|")
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((x, y) => y.日時.localeCompare(x.日時))
    .slice(0, PARTNER_LOG_LIMIT)
  return (
    <Panel
      section="history"
      title="対応履歴"
      aside={
        <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
          {loading && <Loader2 className="w-3 h-3 animate-spin" />}
          {logs.length}件{logs.length >= PARTNER_LOG_LIMIT && `（最新${PARTNER_LOG_LIMIT}件）`}
        </span>
      }
    >
      <form
        className="flex gap-2 mb-3"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await run({ action: "addNote", name: p.name, detail: note.trim() })
            setNote("")
          } catch {
            // 通知に出る
          }
        }}
      >
        <input className={inputClass} placeholder="やり取りのメモを残す" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button type="submit" size="sm" className="h-9" disabled={saving || !note.trim()}>
          追加
        </Button>
      </form>
      {failed && <p className="text-xs text-cream mb-2">この団体の過去の履歴を読めませんでした（全体の最新100件にある分だけ出しています）。</p>}
      {logs.length === 0 ? (
        <p className="text-sm text-muted-foreground">{loading ? "履歴を読み込んでいます…" : "まだ履歴はありません。"}</p>
      ) : (
        <ol className="space-y-2.5 max-h-96 overflow-y-auto">
          {logs.map((l, i) => (
            <li key={`${l.日時}-${i}`} className="text-sm border-l-2 border-border pl-3">
              <p className="text-xs text-muted-foreground tabular-nums">
                {l.日時}
                {l.操作者 && <span className="ml-2">{l.操作者}</span>}
              </p>
              <p>
                <span className="font-bold">{l.操作}</span>
                {l.内容 && <span className="text-muted-foreground">：{l.内容}</span>}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
