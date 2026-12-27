// 「パートナー締結に関する確認」（締結日・公表日の連絡と、各アカウントの投稿文）をパートナー申請の回答から作る
// 文章は決まった型への差し込み。言い換えや要約は担当者が画面で直す

import { formatJa } from "./model"

/** 確認文書に載せるリンク（Discord の招待リンクは団体ごとに違うので入力してもらう） */
export const ANNOUNCE_LINKS = {
  partnerPage: "https://partners.cosmobase.fsif.jp/",
  /** Discord のパートナー限定チャンネルへの申請 */
  memberForm: "https://partners.cosmobase.fsif.jp/member/",
} as const

/** パートナー団体専用ページの案内（確認文書・承認メールで同じ文を使う） */
export const PARTNER_PAGE_GUIDE = `ロゴのダウンロード、掲載情報の修正、イベント登壇・PRの申請、Cosmo Base Library への資料の格納はこちらから行えます。
Discord に参加された方は、下記から申請いただくとパートナー限定チャンネルにご招待します（団体の皆さまでお申し込みいただけます）。
${ANNOUNCE_LINKS.memberForm}`

/** 差出人・運営紹介（個人名を含むので GAS の ANNOUNCE_TEXT に置き、一覧で受け取る。GAS v2.8 以降） */
export type AnnounceText = { sender: string; cbProfile: string; /** 招待リンクに添える一言（GAS v3.2 以降） */ inviteStudent?: string; inviteCompany?: string }

const MISSING_TEXT: AnnounceText = {
  sender: "（差出人：GAS を 2.9.0 以降にすると「設定」で入れられます）",
  cbProfile: "（運営・コミュニティの紹介：GAS を 2.9.0 以降にすると「設定」で入れられます）",
}

/** 招待リンクに添える一言の初期値（GAS が古くて設定から来ないとき） */
const INVITE_DEFAULT = { inviteStudent: "メンバーの皆さまの参加も大歓迎です。", inviteCompany: "社員・関係者の皆さまの参加も大歓迎です。" }

/** 公表の時刻（固定） */
export const PUBLISH_TIME = "10:00"

/** パートナー種別が企業・法人か（学生団体などと、招待リンクに添える一言を変える） */
export function isCompany(fields: Record<string, string>) {
  return /企業|会社|法人/.test(pick(fields, "パートナー種別"))
}

/** 申請の「@ handle」のような、@ の後ろの空白を詰める */
export function tidyHandle(v: string) {
  return v.trim().replace(/^[@＠]\s+/, "@")
}

/** Discord の招待リンクの比較用（https://discord.gg/abc と discord.com/invite/abc を同じに扱う） */
export function inviteCode(url: string) {
  const m = url.trim().match(/(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]+)/i)
  return m ? m[1] : url.trim()
}

const HEADLINE = "＼🤝パートナーシップ締結のお知らせ🚀／"

/** 確認文書のあいさつ：親しい団体向け（短め）と、はじめての団体向け（丁寧） */
export type AnnounceTone = "friendly" | "formal"
export const ANNOUNCE_TONES: { value: AnnounceTone; label: string }[] = [
  { value: "formal", label: "はじめましての団体（丁寧）" },
  { value: "friendly", label: "仲のいい団体（短め）" },
]

const GREETING: Record<AnnounceTone, { open: string; close: string }> = {
  friendly: {
    open: "　この度は Cosmo Base のパートナーとなっていただきありがとうございます。改めてパートナーシップ締結に関してご報告いたします。",
    close: `また、パートナーシップの公表に先立ち下記投稿文のご確認をお願いいたします。
追記したい文章等がございましたらお気軽に連絡いただけますと幸いです。（公表日が遅れることなどは気にしないでください。）`,
  },
  formal: {
    open: "　この度は、Cosmo Base のパートナーとして参画いただけますこと、心より感謝申し上げます。改めて、パートナーシップ締結に関する詳細事項をご案内いたします。基本的なプラットフォームは Discord 上で提供しておりますので、団体の皆さまもぜひご参加ください（下記の招待リンクよりご参加いただけます）。",
    close: `■ 公表に向けたご確認のお願い
パートナーシップ締結の周知に際し、下記の投稿内容のご確認をお願いいたします。
文言の修正や追記のご希望がございましたら、お気軽にお申し付けください。パートナー様のご意向を最優先に調整させていただきますので、公表日の延期等については一切お気になさらず、率直なフィードバックをいただけますと幸いです。
今後とも、末永くよろしくお願い申し上げます。`,
  },
}

export type AnnounceInput = {
  /** 団体名（営業リストの表記） */
  name: string
  /** パートナー申請の回答（見出し → 値） */
  fields: Record<string, string>
  signDate: string
  publishDate: string
  /** この団体経由の Discord 招待リンク */
  discordInvite: string
  /** 公開した note の記事 URL（まだなら空） */
  noteUrl?: string
  /** 差出人・運営紹介（GAS から） */
  text?: AnnounceText
  /** あいさつの種類（無ければ丁寧） */
  tone?: AnnounceTone
  /** CB HP のニュースの URL（Discord の投稿に入れる） */
  newsUrl?: string
}

/** note の URL がまだ無いときに入れておく文字 */
export const NOTE_PLACEHOLDER = "（note のリンク）"

/** CB HP のニュースの URL が分からないときに入れておく文字 */
export const NEWS_PLACEHOLDER = "（CB HP のニュースのリンク）"
export const DISCORD_HEADING = "Discord投稿(Cosmo Base)"

/**
 * CB HP のニュースの URL の予想。公開済みのものは団体名の英字を小文字にした形が多い（LYNCS → /news/lyncs、KIT-AURORA → /news/kitaurora）。
 * 決めるのは広報ツール側なので、画面で直せるようにする。英字が無ければ空
 */
export function guessNewsUrl(name: string, listedId = "") {
  const words = (listedId || name).normalize("NFKC").match(/[A-Za-z][A-Za-z0-9 _.-]*/g) ?? []
  const slug = words.sort((a, b) => b.length - a.length)[0]?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? ""
  return slug ? `https://cosmobase.fsif.jp/news/${slug}` : ""
}

export type AnnounceSection = { id: string; heading: string; text: string; /** X の投稿など、文字数を気にするもの */ limit?: number }

/** 見出しの表記ゆれ（申請と修正フォームで違う）を吸収して値を取る */
export function pick(fields: Record<string, string>, ...keys: string[]): string {
  const norm = (s: string) => s.normalize("NFKC").replace(/\s/g, "")
  const entries = Object.entries(fields).map(([k, v]) => [norm(k), v] as const)
  for (const key of keys) {
    const hit = entries.find(([k]) => k === norm(key)) ?? entries.find(([k]) => k.startsWith(norm(key)))
    if (hit && hit[1].trim()) return hit[1].trim()
  }
  return ""
}

/** 「宇宙科学総合研究会(LYNCS)」→「LYNCS」。かっこが無ければそのまま */
export function shortName(name: string) {
  const m = name.normalize("NFKC").match(/\(([^()]+)\)\s*$/)
  return (m ? m[1] : name).trim()
}

/** https://x.com/keio_LYNCS → @keio_LYNCS */
export function handleOf(url: string, hosts: RegExp): string {
  const m = url.match(new RegExp(`^https?://(?:www\\.)?(?:${hosts.source})/@?([\\w.]+)`, "i"))
  return m ? `@${m[1]}` : ""
}

function dateJa(v: string) {
  const s = formatJa(v, false)
  return s === "—" ? "（未定）" : s
}

/** 空の行を詰めて、続く空行を1つにする */
function tidy(text: string) {
  return text.replace(/\n{3,}/g, "\n\n").trim()
}

export function buildAnnouncement({ name, fields, signDate, publishDate, discordInvite, noteUrl, text = MISSING_TEXT, tone = "formal", newsUrl }: AnnounceInput): AnnounceSection[] {
  const short = shortName(name)
  const tag = `#${short.normalize("NFKC").replace(/[\s・()（）「」]/g, "")}`
  const furigana = pick(fields, "ふりがな")
  const kind = pick(fields, "パートナー種別")
  const activity = pick(fields, "活動・事業内容")
  const achievements = pick(fields, "主な実績")
  const intro50 = pick(fields, "団体紹介（50文字）", "団体紹介の文章(50文字以下)", "団体紹介(50")
  const intro250 = pick(fields, "団体紹介（250文字）", "団体紹介の文章(250文字以下)", "団体紹介(250") || activity
  const hp = pick(fields, "SNSリンク(HP)")
  const x = tidyHandle(pick(fields, "SNSリンク(X)"))
  const insta = tidyHandle(pick(fields, "SNSリンク(Instagram)"))
  const facebook = pick(fields, "SNSリンク(Facebook)")
  const note = pick(fields, "SNSリンク(note)")
  const others = ["SNSリンク(そのほか①)", "SNSリンク(そのほか②)", "SNSリンク(そのほか③)", "SNSリンク(その他①)", "SNSリンク(その他②)"]
    .map((k) => pick(fields, k))
    .filter(Boolean)
  const xHandle = handleOf(x, /x\.com|twitter\.com/) || x
  const instaHandle = handleOf(insta, /instagram\.com/) || insta

  const accountLine = (handle: string) => (handle ? `\n\n👇${short}様のアカウントはこちら！\n${handle}` : "")
  const hashtags = (...extra: string[]) => ["#CosmoBase", ...extra, tag, "#宇宙", "#パートナーシップ", kind ? `#${kind.replace(/\s/g, "")}` : ""].filter(Boolean).join(" ")

  // 企業・法人は「法人概要」「法人名」
  const org = isCompany(fields) ? "法人" : "団体"
  const profile = tidy(`【${name} ${org}概要】
${org}名：${name}${furigana ? `（${furigana}）` : ""}
${activity ? `活動内容：${activity}` : ""}
${achievements ? `主な実績：${achievements}` : ""}
${hp ? `公式サイト：${hp}` : ""}
${x ? `X：${x}` : ""}
${insta ? `Instagram：${insta}` : ""}
${facebook ? `Facebook：${facebook}` : ""}
${note ? `note：${note}` : ""}
${others.map((o) => `その他：${o}`).join("\n")}`).replace(/\n\n/g, "\n")

  const article = (lead: string) =>
    tidy(`${lead}
【${name}様の紹介】
${intro250}

本パートナーシップは、宇宙に関心を持つ人々の学びと交流の機会を広げ、宇宙をより身近に感じられる環境を共につくることを目的として実現いたしました。
今後、Cosmo Base は ${short}様と連携し、それぞれの活動や知見を生かしながら、宇宙をさらに身近にするための取り組みを進めてまいります。

${profile}

${text.cbProfile}`)

  const inviteNote = (isCompany(fields) ? text.inviteCompany || INVITE_DEFAULT.inviteCompany : text.inviteStudent || INVITE_DEFAULT.inviteStudent).trim()

  // 紹介文が「〇〇は、」で始まるときは「〇〇様は、」にする
  const honorific = (intro: string) => {
    const self = [name, short].find((n) => n && intro.startsWith(`${n}は`))
    return self ? `${self}様${intro.slice(self.length)}` : intro
  }
  const withHandle = (handle: string) => (handle && handle.startsWith("@") ? `${name}（${handle}）` : name)

  return [
    {
      id: "confirm",
      heading: "パートナー締結に関する確認",
      text: tidy(`${text.sender}

${GREETING[tone].open}

以下パートナーシップ締結に関する事項
締結日：${dateJa(signDate)}
公表日：${dateJa(publishDate)}${publishDate ? ` ${PUBLISH_TIME}` : ""}
※公表日前日18:00時点で下記投稿文の確認が取れない場合は、公表日を1日ずつ延期します。

パートナー団体専用ページ
${ANNOUNCE_LINKS.partnerPage}
${PARTNER_PAGE_GUIDE}

パートナー団体経由の招待リンク
${discordInvite.trim() || "（招待リンク）"}
こちらのリンクは Cosmo Base を紹介する際などにもご活用ください。${inviteNote}

${GREETING[tone].close}`),
    },
    {
      id: "cb_x",
      // Cosmo Base の X は有料プランなので長文も投稿できる（文字数の上限を出さない）
      heading: "X(旧Twitter)投稿(Cosmo Base アカウント)",
      text: tidy(`${HEADLINE}

「${name}」様とパートナーシップを締結いたしました✨
${intro50}${accountLine(xHandle)}

${hashtags()}`),
    },
    {
      id: "cb_instagram",
      heading: "Instagram投稿(Cosmo Base アカウント)",
      text: tidy(`${HEADLINE}
【Cosmo Base × ${name}】

「${name}」様とパートナーシップを締結いたしました✨
${intro50}

🌟主な活動内容
${activity}
Cosmo Base の「宇宙をもっと身近にする」という理念のもと、互いの活動を生かしながら連携していきます🤝

これから一緒に、宇宙への興味や学びが広がる取り組みを進めてまいります！🚀${accountLine(instaHandle)}

${hashtags()}`),
    },
    {
      id: "cb_note",
      heading: "note及びHP投稿文(Cosmo Base アカウント)",
      text: article(`Cosmo Base はこのたび、「${name}」様とパートナーシップを締結したことをお知らせいたします。`),
    },
    {
      id: "cb_discord",
      heading: DISCORD_HEADING,
      text: tidy(`皆さんこんにちは！
Cosmo Base運営です🚀

Cosmo Baseは新たに${name}様とパートナーシップを締結いたしました🌏

${honorific(intro250)}

詳細はこちらをご確認ください。
${newsUrl?.trim() || NEWS_PLACEHOLDER}`),
    },
    {
      id: "fsif_x",
      heading: "X(旧Twitter)投稿(FSIF アカウント)",
      limit: 140,
      text: tidy(`${HEADLINE}

FSIF が運営する宇宙コミュニティ「Cosmo Base」は、「${withHandle(xHandle)}」様とパートナーシップを締結いたしました✨

詳細はこちら
${noteUrl?.trim() || NOTE_PLACEHOLDER}`),
    },
    {
      id: "fsif_instagram",
      heading: "Instagram投稿(FSIF アカウント)",
      text: tidy(`${HEADLINE}
FSIF が運営する宇宙コミュニティ「Cosmo Base」は、「${withHandle(instaHandle)}」様とパートナーシップを締結いたしました✨

${intro50}

今後の共同企画や情報発信にも、ぜひご注目ください。

${hashtags("#FSIF")}`),
    },
    {
      id: "fsif_hp",
      heading: "HP投稿文(FSIF アカウント)",
      text: article(`FSIF が運営する宇宙コミュニティ「Cosmo Base」はこのたび、「${name}」様とパートナーシップを締結したことをお知らせいたします。`),
    },
    {
      id: "images",
      heading: "画像",
      text: tidy(`パートナー締結紹介画像①：X、HP、note の投稿で使用する。
パートナー締結紹介画像②：Instagram の投稿で使用する。`),
    },
  ]
}

/** 下書きの見出し（確認文書を読み取るときの区切り） */
export const ANNOUNCE_HEADINGS = buildAnnouncement({ name: "", fields: {}, signDate: "", publishDate: "", discordInvite: "" }).map((s) => s.heading)

/** 確認文書から読み取った文章を下書きにする。note の URL が記録済みなら、空けてあったところに入れる */
export function sectionsFromDoc(blocks: { heading: string; text: string }[], noteUrl: string): AnnounceSection[] {
  return blocks.map((b, i) => ({ id: `doc-${i}`, heading: b.heading, text: noteUrl.trim() ? b.text.replaceAll(NOTE_PLACEHOLDER, noteUrl.trim()) : b.text }))
}

/** X の文字数（全角を1、半角を0.5、URL は11.5として数える） */
export function xLength(text: string) {
  const urls = text.match(/https?:\/\/\S+/g) ?? []
  let rest = text
  for (const u of urls) rest = rest.replace(u, "")
  let n = urls.length * 11.5
  for (const ch of rest) n += /[\u0000-ჿ -‍‐-‟′-‷]/.test(ch) ? 0.5 : 1
  return Math.ceil(n)
}
