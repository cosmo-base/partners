"use client"

import { useState } from "react"
import { UserFacingError } from "@/lib/submit"

/** 送信中・完了・エラーの状態をまとめて扱う */
export function useSubmit() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(task: () => Promise<void>) {
    setIsSubmitting(true)
    setError(null)
    try {
      await task()
      setIsSuccess(true)
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch (e) {
      console.error("送信エラー:", e)
      setError(e instanceof UserFacingError ? e.message : "送信に失敗しました。時間をおいて再度お試しください。")
    } finally {
      setIsSubmitting(false)
    }
  }

  return { isSubmitting, isSuccess, error, setError, run }
}
