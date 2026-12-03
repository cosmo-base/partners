import { supabase } from "./supabase"
import { MAX_UPLOAD_MB } from "./config"

/** 入力チェックや送信で利用者に見せるエラー */
export class UserFacingError extends Error {}

/** ファイルサイズ・拡張子を検証する。問題があれば UserFacingError を投げる */
export function validateFile(file: File, allowedExtensions?: readonly string[]) {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new UserFacingError(`ファイルサイズが${MAX_UPLOAD_MB}MBを超えています（${(file.size / 1024 / 1024).toFixed(1)}MB）。`)
  }
  if (allowedExtensions) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
    if (!allowedExtensions.includes(ext)) {
      throw new UserFacingError(`対応していないファイル形式です（対応：${allowedExtensions.join(", ")}）。`)
    }
  }
}

/**
 * Supabase Storage にアップロードし、公開URLを返す。
 * 日本語ファイル名でのエラーを避けるため、保存名は英数字のみで生成する。
 */
export async function uploadToStorage(bucket: "logos" | "library", file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin"
  const path = `public/${Date.now()}_${Math.random().toString(36).slice(2, 9)}.${ext}`

  const { error } = await supabase.storage.from(bucket).upload(path, file)
  if (error) throw new UserFacingError("ファイルのアップロードに失敗しました。時間をおいて再度お試しください。")

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

/** GAS（スプレッドシート連携）へ JSON を送信する */
export async function postToGas(url: string, data: Record<string, unknown>) {
  let response: Response
  try {
    response = await fetch(url, {
      method: "POST",
      body: JSON.stringify(data),
      // GAS は CORS プリフライトに応答しないため text/plain で送る
      headers: { "Content-Type": "text/plain" },
    })
  } catch {
    throw new UserFacingError("通信に失敗しました。ネットワーク環境をご確認のうえ、再度お試しください。")
  }
  if (!response.ok) {
    throw new UserFacingError(`送信に失敗しました（エラーコード: ${response.status}）。時間をおいて再度お試しください。`)
  }
}

/**
 * Google フォームへ送信する。
 * no-cors のため応答の中身は読めず、通信自体が失敗した場合のみエラーになる。
 */
export async function postToGoogleForm(action: string, fields: Record<string, string>) {
  const body = new FormData()
  for (const [key, value] of Object.entries(fields)) body.append(key, value)
  try {
    await fetch(action, { method: "POST", mode: "no-cors", body })
  } catch {
    throw new UserFacingError("通信に失敗しました。ネットワーク環境をご確認のうえ、再度お試しください。")
  }
}

/** FormData をプレーンなオブジェクトにする（ファイル項目は除く） */
export function formToObject(form: HTMLFormElement): Record<string, string> {
  const data: Record<string, string> = {}
  new FormData(form).forEach((value, key) => {
    if (typeof value === "string") data[key] = value
  })
  return data
}
