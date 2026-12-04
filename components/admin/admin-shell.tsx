"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { AlertTriangle, CheckCircle2, ExternalLink, Loader2, LogOut, RefreshCw, Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getGasUrl, saveGasUrl } from "@/lib/admin/api"
import { ADMIN_GAS_URL, ADMIN_GAS_VERSION, GOOGLE_CLIENT_ID, LINKS } from "@/lib/config"
import { cn } from "@/lib/utils"
import logoImg from "../../public/logos/CosmoBase_logo_horizontal_navy.png"
import { useAdmin } from "./admin-provider"
import { inputClass } from "./ui"

const NAV = [
  { href: "/admin/", label: "ダッシュボード" },
  { href: "/admin/logs/", label: "対応履歴" },
  { href: "/admin/settings/", label: "設定" },
]

export function AdminShell({ children }: { children: ReactNode }) {
  const { configured, loading, saving, reload, data, notice, error, user, logout } = useAdmin()
  const pathname = usePathname()

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-navy">
        <div className="mx-auto max-w-7xl px-2 sm:px-4 flex flex-wrap items-center gap-x-3">
          <Link href="/admin/" className="flex items-center shrink-0" aria-label="パートナー管理 トップ">
            <Image src={logoImg} alt="Cosmo Base" className="h-12 w-auto" priority />
            <span className="hidden sm:inline text-xs font-medium tracking-[0.15em] text-cream border-l border-border pl-3 -ml-1">ADMIN</span>
          </Link>
          <nav className="order-last w-full sm:order-none sm:w-auto flex items-center gap-1 sm:ml-2 pb-2 sm:pb-0 overflow-x-auto">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm whitespace-nowrap transition-colors",
                  pathname === n.href ? "bg-secondary text-foreground font-bold" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 pr-2 sm:pr-0">
            <span className="hidden md:inline text-xs text-muted-foreground">{data ? `取得 ${data.fetchedAt}${data.version ? `・GAS v${data.version}` : ""}` : ""}</span>
            {data?.clientMs != null && (
              <span className="hidden md:inline text-xs text-muted-foreground cursor-help" title={timingTitle(data.clientMs, data.timings)}>
                読み込み {(data.clientMs / 1000).toFixed(1)}秒
              </span>
            )}
            <Button variant="outline" size="sm" onClick={() => reload(true)} disabled={loading || saving || !configured || !user} aria-label="再読み込み">
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
              <span className="hidden sm:inline">更新</span>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={LINKS.manageSheet} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">管理シート</span>
              </a>
            </Button>
            {user && (
              <Button variant="ghost" size="sm" onClick={logout} title={`${user.email} からログアウト`} aria-label="ログアウト">
                <LogOut className="w-4 h-4" />
                <span className="hidden lg:inline max-w-48 truncate">{user.email}</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6">
        {configured && user && data && <VersionWarning version={data.version} />}
        {!configured ? (
          <SetupPanel />
        ) : loading && !data ? (
          <Loading />
        ) : !user ? (
          <LoginPanel message={error} />
        ) : error && !data ? (
          <LoadError message={error} />
        ) : (
          children
        )}
      </main>

      {(saving || notice) && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 px-4 w-full max-w-md" role="status">
          <div
            className={cn(
              "flex items-start gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur",
              saving ? "border-border bg-card" : notice?.kind === "ok" ? "border-primary/40 bg-card" : "border-destructive/50 bg-card",
            )}
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mt-0.5 animate-spin text-primary" /> シートに保存しています…
              </>
            ) : notice?.kind === "ok" ? (
              <>
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-primary" /> {notice.text}
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 mt-0.5 text-destructive shrink-0" /> {notice?.text}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const GSI_SRC = "https://accounts.google.com/gsi/client"

/** Google Identity Services のスクリプトを1回だけ読み込む */
function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((resolve, reject) => {
    let el = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`)
    if (!el) {
      el = document.createElement("script")
      el.src = GSI_SRC
      el.async = true
      document.head.appendChild(el)
    }
    el.addEventListener("load", () => resolve())
    el.addEventListener("error", () => reject(new Error("Google ログインを読み込めませんでした")))
  })
}

/** 未ログイン・期限切れのときのログイン画面 */
function LoginPanel({ message }: { message: string | null }) {
  const { login } = useAdmin()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let cancelled = false
    loadGsi()
      .then(() => {
        const id = window.google?.accounts.id
        if (cancelled || !id || !buttonRef.current) return
        id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (res) => void login(res.credential), auto_select: true, use_fedcm_for_prompt: true })
        id.renderButton(buttonRef.current, { theme: "filled_black", size: "large", text: "signin_with", shape: "pill", locale: "ja" })
        // 前にログインした端末なら、ボタンを押さなくても入れる
        id.prompt()
      })
      .catch((e: Error) => !cancelled && setLoadError(e.message))
    return () => {
      cancelled = true
    }
  }, [login])

  return (
    <div className="max-w-md mx-auto py-16 text-center space-y-5">
      <h1 className="text-2xl font-bold">ログイン</h1>
      <p className="text-sm text-muted-foreground leading-relaxed">
        パートナー管理画面は、管理シートを編集できる Google アカウントでログインして使います。
      </p>
      {message && (
        <p className="text-sm rounded-lg border border-destructive/50 bg-destructive/5 px-4 py-3 text-left flex items-start gap-2" role="alert">
          <AlertTriangle className="w-4 h-4 mt-0.5 text-destructive shrink-0" />
          {message}
        </p>
      )}
      {GOOGLE_CLIENT_ID ? (
        <div ref={buttonRef} className="flex justify-center min-h-11" />
      ) : (
        <p className="text-sm text-cream">Google ログインのクライアント ID（NEXT_PUBLIC_GOOGLE_CLIENT_ID）が設定されていません。</p>
      )}
      {loadError && <p className="text-sm text-destructive">{loadError}</p>}
    </div>
  )
}

/** "2.1.0" → [2, 1, 0] */
function parseVersion(v: string) {
  return v.split(".").map((x) => Number(x) || 0)
}

/** GAS が画面の前提より古いか、メジャーバージョンが違うときの警告 */
function VersionWarning({ version }: { version?: string }) {
  if (version) {
    const [ma, mi = 0, pa = 0] = parseVersion(version)
    const [rma, rmi = 0, rpa = 0] = parseVersion(ADMIN_GAS_VERSION)
    if (ma === rma && (mi > rmi || (mi === rmi && pa >= rpa))) return null
  }
  return (
    <div className="mb-6 rounded-xl border border-destructive/50 bg-destructive/5 p-4 text-sm flex items-start gap-2" role="alert">
      <AlertTriangle className="w-4 h-4 mt-0.5 text-destructive shrink-0" />
      <p className="text-muted-foreground">
        <span className="font-bold text-foreground">GAS のバージョンが合っていません。</span>
        この画面は GAS v{ADMIN_GAS_VERSION} 以降（v{ADMIN_GAS_VERSION.split(".")[0]} 系）を前提としていますが、接続先は{version ? ` v${version} ` : "バージョン不明（古いコード）"}です。GAS を更新して再デプロイしてください。
      </p>
    </div>
  )
}

function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
      <Loader2 className="w-5 h-5 animate-spin" /> 管理シートを読み込んでいます…
    </div>
  )
}

function LoadError({ message }: { message: string }) {
  const { reload, setConfigured } = useAdmin()
  return (
    <div className="max-w-xl mx-auto py-16 text-center space-y-4">
      <AlertTriangle className="w-10 h-10 text-destructive mx-auto" />
      <h1 className="text-xl font-bold">管理シートを読み込めませんでした</h1>
      <p className="text-sm text-muted-foreground break-all">{message}</p>
      <div className="flex justify-center gap-2">
        <Button onClick={() => reload()}>再読み込み</Button>
        {!ADMIN_GAS_URL && (
          <Button variant="outline" onClick={() => setConfigured(false)}>
            <Settings2 className="w-4 h-4" /> GASのURLを変更
          </Button>
        )}
      </div>
    </div>
  )
}

/** GAS の URL が未設定のときの初期設定 */
function SetupPanel() {
  const { reload } = useAdmin()
  const [url, setUrl] = useState(() => getGasUrl())
  const valid = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url.trim())
  return (
    <div className="max-w-2xl mx-auto py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-2">初期設定</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          GAS の Web アプリの URL がビルドに設定されていません（通常は GitHub の Actions 変数 ADMIN_GAS_URL から入ります）。
          確認用に、ここで入力した URL をこの端末のブラウザに保存して使うこともできます。
        </p>
      </div>
      <form
        className="glass-card rounded-xl p-5 space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          saveGasUrl(url)
          void reload()
        }}
      >
        <label htmlFor="gas-url" className="block text-sm font-medium">
          Web アプリの URL
        </label>
        <input id="gas-url" className={inputClass} placeholder="https://script.google.com/macros/s/…/exec" value={url} onChange={(e) => setUrl(e.target.value)} />
        {url && !valid && <p className="text-xs text-cream">「https://script.google.com/macros/s/…/exec」の形式で入力してください。</p>}
        <Button type="submit" disabled={!valid}>
          接続する
        </Button>
      </form>
    </div>
  )
}

/** 読み込み時間の内訳（ヘッダーの秒数にマウスを乗せると出る） */
function timingTitle(clientMs: number, timings: { label: string; ms: number }[] = []) {
  const gas = timings.reduce((n, t) => n + t.ms, 0)
  const sec = (ms: number) => `${(ms / 1000).toFixed(1)}秒`
  return [
    `読み込み全体：${sec(clientMs)}`,
    ...timings.map((t) => `・${t.label}：${sec(t.ms)}`),
    timings.length ? `・GAS の処理以外（起動・通信）：${sec(clientMs - gas)}` : "（GAS を 2.5.1 以降にすると内訳が出ます）",
  ].join("\n")
}
