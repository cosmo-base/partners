// ログイン。Google でログインする（またはポータルから引き継ぐ）と、GAS が7日もつセッションを出す。
// - セッションはこのブラウザの localStorage に置く（再読み込み・別のタブでもログインしたまま。ログアウトはポータルとは別）
// - ポータルの「開く」から来たときは、URL の #fsif_ticket=…（引換券）でログインする（Google の画面は出ない）
// - 使えるかどうかは GAS が毎回確かめる（FSIF の Access Manager。つなぐ前は管理シートの編集者と ALLOWED_EMAILS）
// 古い GAS（startSession が無い）のときは、以前と同じく Google の ID トークン（約1時間）をそのまま使う。

const STORAGE_KEY = "cb-admin-session"
const OLD_TOKEN_KEY = "cb-admin-id-token"
const TICKET_PARAM = "fsif_ticket"
/** 期限切れ直前のログインは使わない（秒） */
const MARGIN_SEC = 60

/** ログインしている人。exp は期限（秒） */
export type LoginUser = { email: string; name?: string; picture?: string; exp: number }

type Stored = { token: string; user: LoginUser }

/** JWT の中身（署名は検証しない。古い GAS のときの表示と期限の確認だけに使う） */
export function decodeToken(token: string): LoginUser | null {
  try {
    const part = token.split(".")[1]
    const json = new TextDecoder().decode(Uint8Array.from(atob(part.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))
    const p = JSON.parse(json) as { email?: string; name?: string; picture?: string; exp?: number }
    if (!p.email || !p.exp) return null
    return { email: p.email, name: p.name, picture: p.picture, exp: p.exp }
  } catch {
    return null
  }
}

export function isFresh(user: LoginUser | null | undefined): user is LoginUser {
  return !!user && user.exp - MARGIN_SEC > Date.now() / 1000
}

let memory: Stored | null = null

function read(): Stored | null {
  try {
    // 以前の ID トークンだけの保存は使わない（ログインし直してもらう）
    localStorage.removeItem(OLD_TOKEN_KEY)
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Stored | null
    if (s?.token && isFresh(s.user)) return s
    if (s) localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 保存できない環境ではメモリ上のログインだけで動かす
  }
  return memory && isFresh(memory.user) ? memory : null
}

/** 有効なログイン（GAS のセッション。古い GAS なら ID トークン）。無ければ空 */
export function getToken(): string {
  return read()?.token ?? ""
}

/** ログインしている人（未ログイン・期限切れなら null） */
export function getUser(): LoginUser | null {
  return read()?.user ?? null
}

export function saveLogin(token: string, user: LoginUser) {
  memory = { token, user }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory))
  } catch {
    // メモリ上のログインだけで動かす
  }
}

export function clearToken() {
  memory = null
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 何もしない
  }
}

/** GAS に送る欄：セッションなら { session }、ID トークン（古い GAS）なら { token } */
export function credentialField(token: string): Record<string, string> {
  if (!token) return {}
  return token.startsWith("s1.") ? { session: token } : { token }
}

/** URL の #fsif_ticket=…（ポータルからの引換券）を取り出し、URL からは消す */
export function takeTicket(): string {
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""))
    const ticket = hash.get(TICKET_PARAM)
    if (!ticket) return ""
    hash.delete(TICKET_PARAM)
    const rest = hash.toString()
    window.history.replaceState(null, "", window.location.pathname + window.location.search + (rest ? "#" + rest : ""))
    return ticket
  } catch {
    return ""
  }
}

/** GAS から「ログインが必要」「使えない」と返されたときのエラー */
export class AuthError extends Error {}
