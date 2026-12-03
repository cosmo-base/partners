// Google ログイン（Google Identity Services の ID トークン）
// トークンの検証と権限の確認は GAS 側で行う。ここでは保存と有効期限の確認だけ

const TOKEN_KEY = "cb-admin-id-token"
/** 期限切れ直前のトークンは使わない（秒） */
const MARGIN_SEC = 60

export type LoginUser = { email: string; name?: string; picture?: string; exp: number }

/** JWT の中身（署名は検証しない。表示と期限の確認だけに使う） */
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

export function isFresh(user: LoginUser | null): user is LoginUser {
  return !!user && user.exp - MARGIN_SEC > Date.now() / 1000
}

/** 有効なトークンを返す。期限切れなら消して空を返す */
export function getToken(): string {
  try {
    const t = localStorage.getItem(TOKEN_KEY) ?? ""
    if (t && isFresh(decodeToken(t))) return t
    if (t) localStorage.removeItem(TOKEN_KEY)
  } catch {
    // 保存できない環境では毎回ログインしてもらう
  }
  return memoryToken && isFresh(decodeToken(memoryToken)) ? memoryToken : ""
}

let memoryToken = ""

export function saveToken(token: string) {
  memoryToken = token
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // メモリ上のトークンだけで動かす
  }
}

export function clearToken() {
  memoryToken = ""
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // 何もしない
  }
}

/** GAS から「ログインが必要」と返されたときのエラー */
export class AuthError extends Error {}
