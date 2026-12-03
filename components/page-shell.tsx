import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { StarBackground } from "@/components/star-background"
import { Header } from "@/components/header"
import { SiteFooter } from "@/components/site-footer"
import { cn } from "@/lib/utils"

interface PageShellProps {
  children: ReactNode
  /** 指定するとページ見出しを表示する */
  title?: string
  description?: ReactNode
  /** トップへ戻るリンクを表示するか（下層ページ用） */
  backLink?: boolean
  width?: "narrow" | "wide"
}

export function PageShell({ children, title, description, backLink = true, width = "narrow" }: PageShellProps) {
  return (
    <div className="min-h-screen relative">
      <StarBackground />
      <div className="relative z-10 flex flex-col min-h-screen">
        <Header />
        <main className={cn("flex-1 container mx-auto px-4 py-8", width === "narrow" && "max-w-3xl")}>
          {(backLink || title) && <PageIntro title={title} description={description} backLink={backLink} />}
          {children}
        </main>
        <SiteFooter />
      </div>
    </div>
  )
}

/** 戻るリンクとページ見出し。幅を独自に決めるページは本文内で直接使う */
export function PageIntro({ title, description, backLink = true }: Pick<PageShellProps, "title" | "description" | "backLink">) {
  return (
    <>
      {backLink && (
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          パートナーページに戻る
        </Link>
      )}
      {title && (
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold mb-2 text-balance">{title}</h1>
          {description && <p className="text-muted-foreground leading-relaxed">{description}</p>}
        </div>
      )}
    </>
  )
}
