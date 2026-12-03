"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"
import { AlertTriangle, CheckCircle2, ExternalLink, Loader2, RefreshCw, Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getGasUrl, saveGasUrl } from "@/lib/admin/api"
import { ADMIN_GAS_URL, ADMIN_GAS_VERSION, LINKS } from "@/lib/config"
import { cn } from "@/lib/utils"
import logoImg from "../../public/logos/CosmoBase_logo_horizontal_navy.png"
import { useAdmin } from "./admin-provider"
import { inputClass } from "./ui"

const NAV = [
  { href: "/admin/", label: "ダッシュボード" },
  { href: "/admin/logs/", label: "対応履歴" },
]

export function AdminShell({ children }: { children: ReactNode }) {
  const { configured, loading, saving, reload, data, notice, error } = useAdmin()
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
            <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading || saving || !configured} aria-label="再読み込み">
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
              <span className="hidden sm:inline">更新</span>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={LINKS.manageSheet} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">管理シート</span>
              </a>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6">
        {configured && data && <VersionWarning version={data.version} />}
        {!configured ? <SetupPanel /> : error && !data ? <LoadError message={error} /> : loading && !data ? <Loading /> : children}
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

/** GAS のメジャーバージョンが画面の前提と違うときの警告 */
function VersionWarning({ version }: { version?: string }) {
  const major = (v: string) => v.split(".")[0]
  if (version && major(version) === major(ADMIN_GAS_VERSION)) return null
  return (
    <div className="mb-6 rounded-xl border border-destructive/50 bg-destructive/5 p-4 text-sm flex items-start gap-2" role="alert">
      <AlertTriangle className="w-4 h-4 mt-0.5 text-destructive shrink-0" />
      <p className="text-muted-foreground">
        <span className="font-bold text-foreground">GAS のバージョンが合っていません。</span>
        この画面は GAS v{ADMIN_GAS_VERSION} 系を前提としていますが、接続先は{version ? ` v${version} ` : "バージョン不明（古いコード）"}です。GAS を更新して再デプロイしてください。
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
          管理シートとつなぐ GAS の Web アプリの URL を入力してください。GAS のコードとデプロイ手順はリポジトリには置いていないので、管理者から受け取ってください。
          入力した URL はこの端末のブラウザにだけ保存されます。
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
