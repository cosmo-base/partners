"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { fetchAdminData, getGasUrl, postAction, type AdminAction } from "@/lib/admin/api"
import { buildPartners, type AdminData, type Partner } from "@/lib/admin/model"

type Ctx = {
  data: AdminData | null
  partners: Partner[]
  loading: boolean
  error: string | null
  configured: boolean
  setConfigured: (v: boolean) => void
  reload: () => Promise<void>
  /** 書き込みを順に実行し、終わったら1回だけ再読み込みする。失敗時は例外を投げる */
  run: (actions: AdminAction | AdminAction[]) => Promise<unknown[]>
  saving: boolean
  notice: { kind: "ok" | "error"; text: string } | null
  setNotice: (n: Ctx["notice"]) => void
}

const AdminContext = createContext<Ctx | null>(null)

export function useAdmin() {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error("AdminProvider の中で使ってください")
  return ctx
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AdminData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [configured, setConfigured] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<Ctx["notice"]>(null)

  const reload = useCallback(async () => {
    if (!getGasUrl()) {
      setConfigured(false)
      setLoading(false)
      return
    }
    setConfigured(true)
    setLoading(true)
    setError(null)
    try {
      setData(await fetchAdminData())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), notice.kind === "ok" ? 3000 : 8000)
    return () => clearTimeout(t)
  }, [notice])

  const run = useCallback(
    async (actions: AdminAction | AdminAction[]) => {
      setSaving(true)
      const list = Array.isArray(actions) ? actions : [actions]
      const results: unknown[] = []
      try {
        for (const a of list) results.push(await postAction(a))
        setNotice({ kind: "ok", text: "シートに保存しました" })
        await reload()
        return results
      } catch (e) {
        const text = e instanceof Error ? e.message : String(e)
        setNotice({ kind: "error", text: `保存できませんでした：${text}` })
        if (results.length) await reload()
        throw e
      } finally {
        setSaving(false)
      }
    },
    [reload],
  )

  const partners = useMemo(() => (data ? buildPartners(data) : []), [data])

  return (
    <AdminContext.Provider value={{ data, partners, loading, error, configured, setConfigured, reload, run, saving, notice, setNotice }}>
      {children}
    </AdminContext.Provider>
  )
}
