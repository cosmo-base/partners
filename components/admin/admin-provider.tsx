"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { fetchAdminData, getGasUrl, postAction, postActionWithList, startSession, type AdminAction, type SessionResult, type WithList } from "@/lib/admin/api"
import { AuthError, clearToken, decodeToken, getToken, getUser, saveLogin, takeTicket, type LoginUser } from "@/lib/admin/auth"
import { buildPartners, type AdminData, type Partner } from "@/lib/admin/model"

type Ctx = {
  data: AdminData | null
  partners: Partner[]
  loading: boolean
  error: string | null
  configured: boolean
  setConfigured: (v: boolean) => void
  /** ログイン中の人（未ログイン・期限切れなら null） */
  user: LoginUser | null
  /** Google から受け取った ID トークンでログインする（GAS から7日もつセッションをもらう） */
  login: (token: string) => Promise<void>
  logout: () => void
  /** fresh なら GAS のキャッシュを使わず読み直す */
  reload: (fresh?: boolean) => Promise<void>
  /** 書き込みを順に実行し、終わったら1回だけ再読み込みする。失敗時は例外を投げる */
  run: (actions: AdminAction | AdminAction[]) => Promise<unknown[]>
  saving: boolean
  notice: { kind: "ok" | "error"; text: string } | null
  setNotice: (n: Ctx["notice"]) => void
}

const AdminContext = createContext<Ctx | null>(null)

/** GAS が出したセッションを保存する */
function acceptSession(r: SessionResult) {
  saveLogin(r.session, { email: r.me.email, name: r.me.name, exp: Math.floor(Date.parse(r.expiresAt) / 1000) })
}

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
  const [user, setUser] = useState<LoginUser | null>(null)

  /** ログインが切れた・権限がないときは、トークンを消してログイン画面に戻す */
  const signOut = useCallback((message?: string) => {
    clearToken()
    setUser(null)
    setLoading(false)
    setError(message ?? null)
  }, [])

  const reload = useCallback(async (fresh = false) => {
    if (!getGasUrl()) {
      setConfigured(false)
      setLoading(false)
      return
    }
    setConfigured(true)
    const token = getToken()
    if (!token) return signOut()
    setUser(getUser())
    setLoading(true)
    setError(null)
    try {
      const started = performance.now()
      const d = await fetchAdminData(fresh)
      const clientMs = Math.round(performance.now() - started)
      setData({ ...d, clientMs })
      logTimings(clientMs, d.timings)
    } catch (e) {
      if (e instanceof AuthError) return signOut(e.message)
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [signOut])

  const login = useCallback(
    async (credential: string) => {
      setLoading(true)
      try {
        const r = await startSession({ token: credential })
        if (r) acceptSession(r)
        else {
          // 古い GAS：ID トークンをそのまま使う（約1時間）
          const u = decodeToken(credential)
          if (u) saveLogin(credential, u)
        }
        await reload()
      } catch (e) {
        if (e instanceof AuthError) {
          signOut(e.message)
          window.google?.accounts.id.disableAutoSelect()
        } else {
          setLoading(false)
          setError(e instanceof Error ? e.message : String(e))
        }
      }
    },
    [reload, signOut],
  )

  const logout = useCallback(() => {
    signOut()
    setData(null)
    window.google?.accounts.id.disableAutoSelect()
  }, [signOut])

  // 開いたとき：ポータルからの引換券があれば、それでログインしてから読み込む（だめなら普通のログイン画面）
  useEffect(() => {
    const ticket = getGasUrl() ? takeTicket() : ""
    if (!ticket) {
      void reload()
      return
    }
    startSession({ ticket })
      .then((r) => r && acceptSession(r))
      .catch(() => {})
      .finally(() => void reload())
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
        // 最後の操作だけ、保存後の一覧も一緒にもらう（読み直しの呼び出しを省く）
        let listed: WithList | null = null
        for (const [i, a] of list.entries()) {
          if (i < list.length - 1) {
            results.push(await postAction(a))
            continue
          }
          const started = performance.now()
          const res = await postActionWithList(a)
          results.push(res.result)
          if (res.listed) {
            listed = res
            const clientMs = Math.round(performance.now() - started)
            setData({ ...res.list, clientMs })
            logTimings(clientMs, res.list.timings, "保存＋読み込み")
          }
        }
        setNotice({ kind: "ok", text: "シートに保存しました" })
        if (!listed) await reload()
        return results
      } catch (e) {
        const text = e instanceof Error ? e.message : String(e)
        setNotice({ kind: "error", text: `保存できませんでした：${text}` })
        if (e instanceof AuthError) {
          signOut(`${text}（保存されていない操作は、ログインし直してからもう一度行ってください）`)
          throw e
        }
        if (results.length) await reload()
        throw e
      } finally {
        setSaving(false)
      }
    },
    [reload, signOut],
  )

  const partners = useMemo(() => (data ? buildPartners(data) : []), [data])

  return (
    <AdminContext.Provider value={{ data, partners, loading, error, configured, setConfigured, user, login, logout, reload, run, saving, notice, setNotice }}>
      {children}
    </AdminContext.Provider>
  )
}

/** 読み込みにかかった時間をコンソールに出す（検証ツールのコンソールで見る） */
function logTimings(clientMs: number, timings: { label: string; ms: number }[] = [], what = "読み込み") {
  const gas = timings.reduce((n, t) => n + t.ms, 0)
  console.groupCollapsed(`[admin] ${what} ${(clientMs / 1000).toFixed(1)}秒（GAS の処理 ${(gas / 1000).toFixed(1)}秒）`)
  if (timings.length) console.table(timings.map((t) => ({ 処理: t.label, 秒: +(t.ms / 1000).toFixed(2) })))
  console.log(`GAS の処理以外（起動・通信・リダイレクト）：${((clientMs - gas) / 1000).toFixed(1)}秒`)
  console.groupEnd()
}
