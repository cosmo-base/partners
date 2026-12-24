import { ADMIN_GAS_URL } from "@/lib/config"
import { AuthError, credentialField, getToken } from "./auth"
import type { AdminData, LogEntry } from "./model"

const STORAGE_KEY = "cb-admin-gas-url"

/** GAS の URL。config に未設定なら、この端末で入力した値を使う */
export function getGasUrl(): string {
  if (ADMIN_GAS_URL) return ADMIN_GAS_URL
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ""
  } catch {
    return ""
  }
}

export function saveGasUrl(url: string) {
  try {
    localStorage.setItem(STORAGE_KEY, url.trim())
  } catch {
    // 保存できない環境では毎回入力してもらう
  }
}

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string; code?: string }

/** GAS に POST する。ログイン（セッション。古い GAS なら ID トークン）を必ず付ける */
async function call<T>(body: object): Promise<T> {
  const token = getToken()
  if (!token) throw new AuthError("ログインしてください")
  return send<T>({ ...body, ...credentialField(token) })
}

async function send<T>(body: object): Promise<T> {
  const url = getGasUrl()
  if (!url) throw new Error("GAS の URL が設定されていません")
  const res = await fetch(url, {
    method: "POST",
    body: JSON.stringify(body),
    // GAS は CORS プリフライトに応答しないため text/plain で送る
    headers: { "Content-Type": "text/plain" },
  })
  if (!res.ok) throw new Error(`通信エラー（${res.status}）`)
  const out = (await res.json()) as Envelope<T>
  if (!out.ok) throw out.code === "auth" ? new AuthError(out.error) : new Error(out.error)
  return out.data
}

export type SessionResult = { session: string; expiresAt: string; me: { email: string; name: string } }

/**
 * ログインを始める：Google の ID トークン（{ token }）かポータルの引換券（{ ticket }）を渡し、7日もつセッションをもらう。
 * 古い GAS（startSession が無い）なら null（ID トークンをそのまま使う）
 */
export async function startSession(cred: { token: string } | { ticket: string }): Promise<SessionResult | null> {
  try {
    return await send<SessionResult>({ action: "startSession", ...cred })
  } catch (e) {
    if (!(e instanceof AuthError) && e instanceof Error && e.message.startsWith("不明な操作です")) return null
    throw e
  }
}

/** 一覧を読む。fresh なら GAS のキャッシュ（フォームの回答・パートナー一覧）を使わず読み直す */
export function fetchAdminData(fresh = false): Promise<AdminData> {
  return call<AdminData>({ action: "list", fresh })
}

export type AdminAction =
  | { action: "addPartner"; name: string; status?: string; owner?: string; appliedAt?: string }
  | { action: "setStatus"; name: string; status: string }
  | { action: "setOwner"; name: string; owner: string }
  /** Discord 招待リンクを在庫に足す → { added, skipped, alreadyUsed }（GAS v3.4 以降） */
  | { action: "addInvites"; links: string[] }
  /** 未使用の招待リンクを団体に割り当てる → { link, remaining }（GAS v3.4 以降） */
  | { action: "assignInvite"; name: string }
  /** 営業リストの列を直す（GAS v3.3 以降）。日付の列は yyyy-MM-dd */
  | { action: "setSalesFields"; name: string; fields: Record<string, string> }
  | { action: "setProgress"; name: string; fields: Record<string, string | number>; label?: string; log?: boolean }
  | { action: "setCheck"; name: string; column: string; value: boolean }
  | { action: "postpone"; name: string }
  | { action: "addNote"; name: string; detail: string; kind?: string }
  /** 「パートナー締結に関する確認」を Google ドキュメントにする（GAS v2.3 以降） → { url } */
  | { action: "createConfirmDoc"; name: string; title: string; blocks: { heading: string; text: string }[] }
  /** /admin で直した文章を確認文書に書き戻す（GAS v3.8 以降） → readConfirmDoc と同じ形 */
  | { action: "updateConfirmDoc"; name: string; headings: string[]; changes: { index: number; heading: string; before: string; text: string }[] }
  /** 団体の Drive フォルダを用意し、申請のロゴをダウンロードして保存する → { url, logos, logoErrors } */
  | { action: "ensurePartnerFolder"; name: string; logoUrls?: string[] }
  /** 締結告知画像①②を雛形から作る（GAS v2.4 以降） → { folderUrl, images: [{ label, slidesUrl, imageUrl }] } */
  /** which：①か②の1枚だけ作る（両方を1回で作ると GAS の時間制限を超えることがある） */
  | { action: "makeAnnounceImage"; name: string; logoUrls: string[]; which?: "①" | "②" }
  | { action: "addPartnerListRow"; name: string; row: Record<string, string> }
  /** パートナー一覧の掲載済みの行（id で探す）の、送った見出しのセルを書き換える（GAS v3.1 以降） */
  | { action: "updatePartnerListRow"; name: string; id: string; row: Record<string, string> }
  /** logoUrls：HP 用ロゴで、団体フォルダにロゴが無いときに読む申請のロゴ画像URL */
  | { action: "pushToGitHub"; name: string; target: string; id?: string; overwrite?: boolean; logoUrls?: string[] }
  /** /admin の「設定」を変える（GAS v2.9 以降）。values：{ 項目: 値 } */
  | { action: "setSettings"; values: Record<string, string> }

export function postAction<T = unknown>(body: AdminAction): Promise<T> {
  return call<T>(body)
}

/** その団体の対応履歴（最新30件・新しい順。GAS v2.8 以降）。古い GAS なら null */
export async function fetchPartnerLogs(name: string): Promise<LogEntry[] | null> {
  try {
    return (await call<{ logs: LogEntry[] }>({ action: "partnerLogs", name })).logs
  } catch (e) {
    if (!(e instanceof AuthError) && e instanceof Error && e.message.startsWith("不明な操作です")) return null
    throw e
  }
}

/** パートナー一覧の掲載済みの行を読む（GAS v3.1 以降） */
export async function fetchPartnerListRow(id: string): Promise<Record<string, string>> {
  return (await call<{ id: string; row: Record<string, string> }>({ action: "getPartnerListRow", id })).row
}

/** 確認文書（Google ドキュメント）の文章を見出しごとに読む（GAS v3.7 以降。ドキュメントは変えない） */
export function fetchConfirmDoc(name: string, headings: string[]) {
  return call<{ url: string; title: string; blocks: { heading: string; text: string }[] }>({ action: "readConfirmDoc", name, headings })
}

/** 保存後の一覧も一緒に返してもらう（GAS v2.6 以降。古い GAS なら listed が無く、結果だけが返る） */
export type WithList = { listed: true; result: unknown; list: AdminData }

export async function postActionWithList(body: AdminAction): Promise<WithList | { listed?: undefined; result: unknown }> {
  const res = await call<unknown>({ ...body, withList: true })
  if (res && typeof res === "object" && (res as WithList).listed === true) return res as WithList
  return { result: res }
}
