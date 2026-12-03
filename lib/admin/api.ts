import { ADMIN_GAS_URL } from "@/lib/config"
import { AuthError, getToken } from "./auth"
import type { AdminData } from "./model"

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

/** GAS に POST する。ログイン用の ID トークンを必ず付ける */
async function call<T>(body: object): Promise<T> {
  const url = getGasUrl()
  if (!url) throw new Error("GAS の URL が設定されていません")
  const token = getToken()
  if (!token) throw new AuthError("ログインしてください")
  const res = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ ...body, token }),
    // GAS は CORS プリフライトに応答しないため text/plain で送る
    headers: { "Content-Type": "text/plain" },
  })
  if (!res.ok) throw new Error(`通信エラー（${res.status}）`)
  const out = (await res.json()) as Envelope<T>
  if (!out.ok) throw out.code === "auth" ? new AuthError(out.error) : new Error(out.error)
  return out.data
}

export function fetchAdminData(): Promise<AdminData> {
  return call<AdminData>({ action: "list" })
}

export type AdminAction =
  | { action: "addPartner"; name: string; status?: string; owner?: string; appliedAt?: string }
  | { action: "setStatus"; name: string; status: string }
  | { action: "setOwner"; name: string; owner: string }
  | { action: "setProgress"; name: string; fields: Record<string, string | number>; label?: string; log?: boolean }
  | { action: "setCheck"; name: string; column: string; value: boolean }
  | { action: "postpone"; name: string }
  | { action: "addNote"; name: string; detail: string; kind?: string }

export function postAction<T = unknown>(body: AdminAction): Promise<T> {
  return call<T>(body)
}
