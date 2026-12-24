// 公表の作業：FSIF・CB HP のパートナー一覧の1行と、HP・パートナーページの画像の置き場所

import { handleOf, pick, shortName } from "./announcement"

/** パートナー一覧の見出し（スプレッドシートの並び） */
export const PARTNER_LIST_COLUMNS = [
  "id", "name", "furigana", "type", "logo", "description", "detailedDescription", "website", "twitter", "instagram",
  "facebook", "note", "otherLink1", "otherLink2", "otherLink3", "email", "category", "established", "activities", "achievements", "newsLink",
] as const
export type PartnerListColumn = (typeof PARTNER_LIST_COLUMNS)[number]

export const PARTNER_TYPES = ["organization", "company"] as const

/** 画面に出す名前（スプレッドシートの見出しは英語のまま） */
export const PARTNER_TYPE_LABELS: Record<string, string> = { organization: "団体（organization）", company: "企業（company）" }
export const COLUMN_LABELS: Record<string, string> = {
  id: "表示用ID", name: "団体名", furigana: "ふりがな", type: "種類", logo: "ロゴの場所", description: "紹介文（短い）", detailedDescription: "紹介文（長い）",
  website: "公式サイト", twitter: "X", instagram: "Instagram", facebook: "Facebook", note: "note", otherLink1: "その他のリンク1", otherLink2: "その他のリンク2", otherLink3: "その他のリンク3",
  email: "メール", category: "分野", established: "設立", activities: "活動内容", achievements: "主な実績", newsLink: "note 記事の URL",
}

/** 長い文章の欄（画面で複数行にする） */
export const LONG_COLUMNS: PartnerListColumn[] = ["description", "detailedDescription", "activities", "achievements"]

/** admin_進捗「GitHub反映」（「key 日付」の行）→ key → 日付 */
export function parseGitHubDone(v: string) {
  return new Map(
    v.split("\n").map((l) => l.trim().split(" ")).filter((x) => x[0]).map(([k, d]) => [k, d ?? ""] as const),
  )
}

/** id はファイル名（id.png）にもなるので半角英数字・-・_・. だけ */
export const ID_PATTERN = /^[\w.-]+$/

export function defaultId(name: string) {
  const s = shortName(name).normalize("NFKC").replace(/\s+/g, "")
  return ID_PATTERN.test(s) ? s : ""
}

/** パートナー申請の回答から、パートナー一覧の1行を作る（type・category・newsLink は画面で入れる） */
export function buildPartnerListRow(
  name: string,
  fields: Record<string, string>,
  opts: { id: string; type: string; category: string; newsLink: string },
): Record<PartnerListColumn, string> {
  const handle = (url: string, hosts: RegExp) => handleOf(url, hosts).replace(/^@/, "") || url
  const others = ["SNSリンク(そのほか①)", "SNSリンク(そのほか②)", "SNSリンク(そのほか③)", "SNSリンク(その他①)", "SNSリンク(その他②)", "SNSリンク(その他③)"]
    .map((k) => pick(fields, k))
    .filter(Boolean)
  return {
    id: opts.id,
    name,
    furigana: pick(fields, "ふりがな"),
    type: opts.type,
    logo: opts.id ? `/CosmoBase/${opts.id}.png` : "",
    description: pick(fields, "団体紹介（50文字）", "団体紹介の文章(50文字以下)", "団体紹介(50"),
    detailedDescription: pick(fields, "団体紹介（250文字）", "団体紹介の文章(250文字以下)", "団体紹介(250"),
    website: pick(fields, "SNSリンク(HP)"),
    twitter: handle(pick(fields, "SNSリンク(X)"), /x\.com|twitter\.com/),
    instagram: handle(pick(fields, "SNSリンク(Instagram)"), /instagram\.com/),
    facebook: pick(fields, "SNSリンク(Facebook)"),
    note: pick(fields, "SNSリンク(note)"),
    otherLink1: others[0] ?? "",
    otherLink2: others[1] ?? "",
    otherLink3: others[2] ?? "",
    email: "",
    category: opts.category,
    established: "",
    activities: pick(fields, "活動・事業内容"),
    achievements: pick(fields, "主な実績"),
    newsLink: opts.newsLink,
  }
}

/** 申請の種別から type の初期値（企業なら company） */
export function defaultType(fields: Record<string, string>) {
  return /企業|会社|法人/.test(pick(fields, "パートナー種別")) ? "company" : "organization"
}

