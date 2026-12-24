// パートナー連携マニュアル v3.0 の業務フローを、管理シートのデータから判定する

export type Progress = Partial<Record<
  | "団体名" | "担当者" | "申請日" | "受付完了日" | "審査結果" | "審査日" | "審査_上長確認"
  | "締結連絡日" | "原稿送付日" | "原稿_上長確認" | "原稿承認日"
  | "公表予定日" | "当初公表予定日" | "延期回数" | "チェック" | "メモ" | "確認文書" | "団体フォルダ" | "締結画像" | "締結画像②" | "Discord招待リンク" | "パートナー一覧" | "note記事" | "ロゴPNG" | "GitHub反映" | "申請名" | "更新日時",
  string | boolean
>>

export type RawPartner = {
  name: string
  sales: { row: number; status: string; owner: string; signDate: string; publishDate: string; fields: Record<string, string | boolean> } | null
  publish: { row: number; signDate: string; publishDate: string; checks: Record<string, boolean> } | null
  progress: Progress | null
}

export type LogEntry = { 日時: string; 団体名: string; 操作: string; 内容: string; 操作者?: string }

export type AdminData = {
  partners: RawPartner[]
  logs: LogEntry[]
  statusOptions: string[]
  /** 連絡状況の意味（選択肢に出す。GAS v3.3 以降） */
  statusNotes?: Record<string, string>
  /** Discord 招待リンクの在庫（admin_招待リンク タブ。無ければ null。GAS v3.4 以降）。low：この本数以下で警告 */
  inviteStock?: { unused: number; total: number; low: number } | null
  /** 営業リストの列（GAS v3.3 以降）。date：日付の列、readonly：ここでは変えない列（締結日・公開日） */
  salesColumns?: { key: string; date: boolean; readonly?: boolean }[]
  publishChecks: string[]
  warnings: string[]
  fetchedAt: string
  /** GAS のバージョン（1.0.0 より前の GAS では無い） */
  version?: string
  /** ログインしている人のメールアドレス（GAS v2 以降） */
  user?: string
  /** フォームの回答（GAS v2.2 以降） */
  forms?: Partial<Record<FormKey, FormSet>>
  /** FSIF・CB HP のパートナー一覧（GAS v2.5 以降） */
  partnerList?: PartnerListInfo
  /** 画像をコミットできる GitHub の置き場所（GAS v2.5 以降）。ready：トークンが設定済み */
  githubTargets?: GitHubTarget[]
  /** フォームの回答を GAS のキャッシュから出したとき、読んだ時刻（HH:mm。GAS v2.6 以降） */
  formsCachedAt?: string
  /** /admin の「設定」で変えられる項目（管理シートの admin_設定 タブ。GAS v2.9 以降） */
  settings?: { key: string; value: string; note: string }[]
  /** 確認文書の差出人・投稿文の運営紹介（GAS v2.8 以降） */
  announceText?: { sender: string; cbProfile: string; inviteStudent?: string; inviteCompany?: string }
}

export type GitHubTarget = { key: string; label: string; repo: string; path: string; ready: boolean }

export type PartnerListInfo = {
  configured: boolean
  sheet?: string
  headers: string[]
  /** 掲載済みの団体 */
  entries: { id: string; name: string }[]
  /** 使われている category（候補に出す） */
  categories: string[]
  error?: string
}

/* ─────────── フォームの回答 ─────────── */

export type FormKey = "join" | "update" | "event" | "library"
export type FormRow = { timestamp: string; name: string; fields: Record<string, string> }
export type FormSet = { label: string; configured: boolean; sheet?: string; rows: FormRow[]; error?: string }
export type FormResponse = FormRow & { form: FormKey; label: string }

export const FORM_KEYS: FormKey[] = ["join", "update", "event", "library"]

/** 回答ごとの見出しに添える項目 */
export const FORM_SUMMARY: Record<FormKey, string[]> = {
  join: ["パートナー種別", "担当者名"],
  update: ["担当者名"],
  event: ["登壇の種類", "登壇回"],
  library: ["タイトル", "資料の種類"],
}

const ORG_PREFIXES = /(株式会社|有限会社|合同会社|一般社団法人|一般財団法人|公益社団法人|公益財団法人|特定非営利活動法人|NPO法人|\(株\)|\(有\)|\(同\)|\(一社\)|\(一財\))/gi

/** 団体名の照合用：全角半角・空白・法人格の違いを吸収する */
export function normalizeOrgName(name: string): string {
  return name.normalize("NFKC").replace(ORG_PREFIXES, "").replace(/[\s・･.,、。「」『』"'“”]/g, "").toLowerCase()
}

/** すべてのフォームの回答（新しい順） */
export function allResponses(data: AdminData | null): FormResponse[] {
  if (!data?.forms) return []
  return FORM_KEYS.flatMap((form) => (data.forms?.[form]?.rows ?? []).map((r) => ({ ...r, form, label: data.forms![form]!.label })))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
}

/** 団体につなげた申請名（admin_進捗 の「申請名」。略称で登録した団体と、申請の正式名を結び付ける） */
export function aliasesOf(p: Partner): string[] {
  return String(p.progress["申請名"] ?? "").split(/\n+/).map((s) => s.trim()).filter(Boolean)
}

/** 回答の団体名に近い団体（どちらかの名前がもう一方に含まれる）。つなげる先の候補 */
export function suggestPartners(name: string, partners: Partner[]): Partner[] {
  const key = normalizeOrgName(name)
  if (!key) return []
  return partners.filter((p) => {
    const k = normalizeOrgName(p.name)
    return k.length >= 2 && (key.includes(k) || k.includes(key))
  })
}

/** 団体ごとの回答と、どの団体にも結び付かない回答に分ける（団体名が同じものを先に、次に申請名で） */
export function groupResponses(data: AdminData | null, partners: Partner[]) {
  const byKey = new Map<string, string>()
  for (const p of partners) for (const a of aliasesOf(p)) byKey.set(normalizeOrgName(a), p.name)
  for (const p of partners) byKey.set(normalizeOrgName(p.name), p.name)
  const byPartner = new Map<string, FormResponse[]>()
  const unmatched: FormResponse[] = []
  for (const r of allResponses(data)) {
    const name = r.name && byKey.get(normalizeOrgName(r.name))
    if (!name) unmatched.push(r)
    else byPartner.set(name, [...(byPartner.get(name) ?? []), r])
  }
  return { byPartner, unmatched }
}

export const REVIEW_RESULTS = ["承認", "不承認", "情報不足"] as const

export type StageKey = "sales" | "intake" | "review" | "contract" | "production" | "proof" | "publish" | "done" | "rejected" | "declined"

export const STAGES: Record<StageKey, { label: string; short: string; order: number; page?: string }> = {
  sales: { label: "営業中（申請前）", short: "営業", order: 0 },
  intake: { label: "① 受付", short: "①受付", order: 1, page: "p.07–08" },
  review: { label: "② 審査", short: "②審査", order: 2, page: "p.09–12" },
  contract: { label: "③ 締結の連絡", short: "③締結", order: 3, page: "p.14" },
  production: { label: "④ 制作・送付", short: "④制作", order: 4, page: "p.16–18" },
  proof: { label: "⑤ 原稿確認", short: "⑤原稿確認", order: 5, page: "p.19–20" },
  publish: { label: "⑥ 公表", short: "⑥公表", order: 6, page: "p.21–22" },
  done: { label: "公開済み", short: "公開済", order: 7 },
  rejected: { label: "不承認", short: "不承認", order: 8 },
  declined: { label: "締結見送り", short: "見送り", order: 9 },
}

export const ACTIVE_STAGES: StageKey[] = ["intake", "review", "contract", "production", "proof", "publish"]

/** 上長確認が必要な件数（担当者ごとに担当5団体目まで） */
export const SUPERVISOR_LIMIT = 5
/** 延期がこの日数続いたら上長に相談 */
export const POSTPONE_ALERT = 5

export type Deadline = { label: string; due: Date; dueText: string; overdue: boolean; daysLeft: number }

export type Partner = {
  name: string
  raw: RawPartner
  status: string
  owner: string
  progress: Progress
  appliedAt: string
  signDate: string
  plannedPublish: string
  postponeCount: number
  reviewResult: string
  stage: StageKey
  deadlines: Deadline[]
  /** 期限を過ぎているもののうち最も古いもの */
  overdue: Deadline | null
  /** 次に来る期限 */
  nextDeadline: Deadline | null
  /** 担当者にとって何団体目か（申請日順）。申請前は null */
  ownerIndex: number | null
  needsSupervisor: boolean
  checklist: Record<string, boolean>
}

/* ─────────── 日付 ─────────── */

export function parseDate(v: unknown): Date | null {
  const m = String(v ?? "").match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?/)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0))
}

export function addDays(d: Date, days: number) {
  const r = new Date(d)
  r.setDate(r.getDate() + days)
  return r
}

export function addMonths(d: Date, months: number) {
  const r = new Date(d)
  r.setMonth(r.getMonth() + months)
  return r
}

export function toISODate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function todayISO() {
  return toISODate(new Date())
}

const WEEK = ["日", "月", "火", "水", "木", "金", "土"]

export function formatJa(v: string | Date | null | undefined, withWeekday = true) {
  const d = v instanceof Date ? v : parseDate(v)
  if (!d) return "—"
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日${withWeekday ? `(${WEEK[d.getDay()]})` : ""}`
}

export function formatShort(v: string | Date | null | undefined) {
  const d = v instanceof Date ? v : parseDate(v)
  if (!d) return "—"
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEK[d.getDay()]})`
}

/** 期限日の終わり（23:59）。時刻つきの期限はそのまま */
function endOfDay(d: Date) {
  const r = new Date(d)
  if (r.getHours() === 0 && r.getMinutes() === 0) r.setHours(23, 59, 59)
  return r
}

function deadline(label: string, due: Date | null, now: Date): Deadline | null {
  if (!due) return null
  const end = endOfDay(due)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate())
  const daysLeft = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86400000)
  const hasTime = due.getHours() !== 0 || due.getMinutes() !== 0
  return {
    label,
    due,
    dueText: `${formatShort(due)}${hasTime ? ` ${String(due.getHours()).padStart(2, "0")}:${String(due.getMinutes()).padStart(2, "0")}` : ""}`,
    overdue: now > end,
    daysLeft,
  }
}

/* ─────────── 判定 ─────────── */

/** シートのチェック値（true / "TRUE" など）を真偽値にする */
export function isOn(v: unknown) {
  return v === true || ["TRUE", "✓", "○", "済"].includes(String(v ?? "").trim().toUpperCase())
}

const PRE_APPLICATION = ["", "未連絡", "連絡済", "検討中", "申請待ち"]

function str(v: unknown) {
  return v === true ? "TRUE" : v === false || v == null ? "" : String(v).trim()
}

function stageOf(status: string, p: Progress, appliedAt: string, checks: Record<string, boolean>): StageKey {
  if (status === "締結見送り") return "declined"
  if (status === "公開") return "done"
  if (str(p.審査結果) === "不承認") return "rejected"
  if (PRE_APPLICATION.includes(status) && !appliedAt) return "sales"
  // 連絡状況が「締結」なら受付・審査は済んでいる（admin 導入前からの団体を含む）
  const contracted = status === "締結" || str(p.審査結果) === "承認"
  if (!contracted) {
    if (!str(p.受付完了日)) return "intake"
    return "review"
  }
  if (!str(p.締結連絡日)) return "contract"
  // 原稿の送付・承認は情報公開タブのチェックでも判定する
  if (!str(p.原稿送付日) && !checks["投稿文作成&送付"]) return "production"
  if (!str(p.原稿承認日) && !checks["投稿文承認"]) return "proof"
  return "publish"
}

function deadlinesOf(stage: StageKey, p: Progress, appliedAt: string, planned: string, now: Date): Deadline[] {
  const applied = parseDate(appliedAt)
  const list: (Deadline | null)[] = []
  const plannedDate = parseDate(planned)
  switch (stage) {
    case "intake":
      list.push(deadline("受付（申請から3日以内）", applied && addDays(applied, 3), now))
      break
    case "review":
      list.push(deadline("審査（受付から1週間以内）", (parseDate(p.受付完了日) && addDays(parseDate(p.受付完了日)!, 7)) || null, now))
      break
    case "contract":
      list.push(deadline("締結の連絡（審査から3日以内）", (parseDate(p.審査日) && addDays(parseDate(p.審査日)!, 3)) || null, now))
      break
    case "production":
      list.push(deadline("原稿の送付（締結連絡から1週間以内）", (parseDate(p.締結連絡日) && addDays(parseDate(p.締結連絡日)!, 7)) || null, now))
      break
    case "proof":
      list.push(deadline("原稿の承認（申請から3週間以内）", applied && addDays(applied, 21), now))
      if (plannedDate) {
        const cutoff = addDays(plannedDate, -1)
        cutoff.setHours(18, 0, 0)
        list.push(deadline("原稿確認の締切（公表予定日の前日18:00）", cutoff, now))
      }
      break
    case "publish":
      list.push(deadline("公表予定日", plannedDate, now))
      break
  }
  if (ACTIVE_STAGES.includes(stage)) list.push(deadline("公表（申請から1カ月以内）", applied && addMonths(applied, 1), now))
  return list.filter((d): d is Deadline => !!d)
}

function parseChecklist(v: unknown): Record<string, boolean> {
  try {
    const o = JSON.parse(str(v) || "{}")
    return o && typeof o === "object" ? o : {}
  } catch {
    return {}
  }
}

export function buildPartners(data: AdminData, now = new Date()): Partner[] {
  const base = data.partners.map((raw) => {
    const p: Progress = raw.progress ?? {}
    // 営業リストに無く情報公開タブにだけある団体は締結済み。外部公開のチェックがすべて入っていれば公開済みとみなす
    const external = PUBLISH_STEPS.flatMap((st) => st.columns)
    const checks = raw.publish?.checks ?? {}
    const allPublished = external.every((c) => !(c in checks) || checks[c]) && external.some((c) => c in checks)
    const status = raw.sales ? raw.sales.status : raw.publish ? (allPublished ? "公開" : "締結") : ""
    const owner = str(raw.sales?.owner) || str(p.担当者)
    // 申請日の列はシートに無いため、未入力なら締結日（＝申請日、マニュアル p.03）で代用する
    const appliedAt = str(p.申請日) || str(raw.sales?.signDate) || str(raw.publish?.signDate)
    const plannedPublish = str(p.公表予定日) || str(raw.publish?.publishDate) || str(raw.sales?.publishDate)
    const stage = stageOf(status, p, appliedAt, raw.publish?.checks ?? {})
    const deadlines = deadlinesOf(stage, p, appliedAt, plannedPublish, now)
    const overdueList = deadlines.filter((d) => d.overdue).sort((a, b) => a.due.getTime() - b.due.getTime())
    const upcoming = deadlines.filter((d) => !d.overdue).sort((a, b) => a.due.getTime() - b.due.getTime())
    return {
      name: raw.name,
      raw,
      status,
      owner,
      progress: p,
      appliedAt,
      signDate: str(raw.publish?.signDate) || str(raw.sales?.signDate) || (str(p.審査結果) === "承認" ? appliedAt : ""),
      plannedPublish,
      postponeCount: Number(str(p.延期回数) || 0),
      reviewResult: str(p.審査結果),
      stage,
      deadlines,
      overdue: overdueList[0] ?? null,
      nextDeadline: upcoming[0] ?? null,
      ownerIndex: null as number | null,
      needsSupervisor: false,
      checklist: parseChecklist(p.チェック),
    } satisfies Partner
  })

  // 担当者ごとに申請日順で何団体目かを数える（申請前・見送りは数えない）
  const byOwner = new Map<string, Partner[]>()
  for (const p of base) {
    if (!p.owner || !p.appliedAt || p.stage === "sales" || p.stage === "declined") continue
    byOwner.set(p.owner, [...(byOwner.get(p.owner) ?? []), p])
  }
  for (const list of byOwner.values()) {
    list.sort((a, b) => a.appliedAt.localeCompare(b.appliedAt) || a.name.localeCompare(b.name, "ja"))
    list.forEach((p, i) => {
      p.ownerIndex = i + 1
      p.needsSupervisor = i + 1 <= SUPERVISOR_LIMIT
    })
  }
  return base
}

/* ─────────── チェックリスト（マニュアル p.21・p.24） ─────────── */

// マニュアル p.24 をもとに、/admin で作る今の手順に合わせたもの（Kodama の工程は /admin の機能に置き換え）。
// key はチェックの保存に使うので、意味が変わらない項目は変えない
export const CHECKLISTS: { title: string; page: string; items: { key: string; label: string; supervisor?: boolean }[] }[] = [
  {
    title: "受付〜締結",
    page: "p.24",
    items: [
      { key: "basic", label: "フォームの回答で基本情報（団体名・連絡先・紹介文・URL・ロゴ）を確認" },
      { key: "activity", label: "基本情報をもとに活動の有無（過去1年以内）を確認" },
      { key: "missing", label: "不足があれば「追加情報の確認」メールで再申請を依頼" },
      { key: "registered", label: "申請を受け付けて管理シートに登録" },
      { key: "reviewed", label: "審査（受付から1週間以内）" },
      { key: "reviewSupervisor", label: "上長確認（担当5団体目まで）", supervisor: true },
      { key: "resultMail", label: "承認なら締結を連絡、不承認なら「不承認」メールを送信" },
      { key: "proposeDate", label: "公表日（申請から1カ月以内）を提案" },
    ],
  },
  {
    title: "制作〜公表",
    page: "p.24",
    items: [
      { key: "discordInvite", label: "団体ごとの Discord 招待リンクを在庫から割り当て" },
      { key: "folderImages", label: "団体フォルダを用意し、締結画像①②を作成" },
      { key: "draftDoc", label: "「締結の確認・投稿文」で下書きを直し、Google ドキュメントにして誤字・リンク・日付・画像を確認" },
      { key: "draftSupervisor", label: "上長確認（担当5団体目まで）", supervisor: true },
      { key: "pdfSent", label: "ドキュメントを PDF にして「承認通知・原稿確認依頼」メールで送付" },
      { key: "approved", label: "原稿（HP・note）とSNSの投稿文・画像の承認を受領" },
      { key: "publishAll", label: "「公表の作業」で全媒体を同日に公開し、表示を確認" },
      { key: "sheetUpdated", label: "管理シートのチェック・連絡状況を更新" },
    ],
  },
  {
    title: "公表前の最終チェック",
    page: "p.21",
    items: [
      { key: "final_approval", label: "原稿（HP・note）とSNSの投稿文・画像の承認を期限までに受け取っている" },
      { key: "final_basic", label: "団体名・ロゴ・URL・締結日が正しい" },
      { key: "final_links", label: "すべての媒体の内容とリンクが一致している" },
      { key: "final_images", label: "画像は横長（①）・縦長（②）の両方を確認した" },
      { key: "final_sheet", label: "公開日・内部手続きのチェックが最新になっている" },
    ],
  },
]

/* ─────────── 情報公開タブのチェック列（マニュアル p.16・p.22） ─────────── */

export const INTERNAL_CHECKS = ["画像作成", "投稿文作成&送付", "投稿文承認"] as const

/** 情報公開タブの列名を、画面で読みやすくしたもの（シートの見出しは変えない） */
export const CHECK_LABELS: Record<string, string> = {
  "投稿文作成&送付": "投稿文を作成して送付",
  "投稿文承認": "投稿文の承認",
  FSIF_HP: "FSIF HP", CB_HP: "CB HP", CBパートナー: "CB パートナーページ", CB_note: "CB note",
  CB_X: "CB X", CB_Instagram: "CB Instagram", CB_Instagram_story: "CB Instagram ストーリー",
  FSIF_X: "FSIF X", FSIF_Instagram: "FSIF Instagram", CB_Disco: "CB Discord",
}

/** 公表当日の順番どおり */
export const PUBLISH_STEPS: { columns: string[]; label: string; owner: string }[] = [
  { columns: ["FSIF_HP"], label: "FSIF HP：ニュース公開（広報ツール）・パートナー一覧に掲載", owner: "FSIF広報部" },
  { columns: ["CB_HP", "CBパートナー"], label: "CB HP：ニュース公開（広報ツール）・パートナー一覧・パートナーページの画像", owner: "FSIF広報部" },
  { columns: ["CB_note"], label: "CB noteに記事を公開", owner: "担当者" },
  { columns: ["CB_X", "CB_Instagram", "CB_Instagram_story"], label: "CBのX・Instagram（投稿・ストーリー）で告知", owner: "担当者" },
  { columns: ["FSIF_X", "FSIF_Instagram"], label: "FSIFのX・Instagramで告知", owner: "担当者" },
  { columns: ["CB_Disco"], label: "コミュニティ（Discord）で締結を案内", owner: "担当者" },
]
