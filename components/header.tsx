import Image from "next/image"
import Link from "next/link"
import { Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LINKS } from "@/lib/config"
import logoImg from "../public/logos/CosmoBase_logo_horizontal_navy.png"

// ヘッダーはタグラインなしロゴ。ロゴ地と同じ Cosmo Navy の面に置く
export function Header() {
  return (
    <header className="relative z-10 border-b border-border/60 bg-navy">
      <div className="container mx-auto px-2 sm:px-4 py-1 flex items-center justify-between gap-4">
        <Link href="/" aria-label="パートナーページ トップへ" className="flex items-center min-w-0">
          <Image src={logoImg} alt="Cosmo Base" className="h-14 md:h-16 w-auto" priority />
          <span className="hidden sm:inline text-xs font-medium tracking-[0.2em] text-muted-foreground border-l border-border pl-3 -ml-1">
            PARTNERS
          </span>
        </Link>
        <Button asChild variant="outline" className="gap-2 shrink-0 mr-2 sm:mr-0">
          <a href={LINKS.partnerList} target="_blank" rel="noopener noreferrer">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">パートナー一覧</span>
            <span className="sm:hidden">一覧</span>
          </a>
        </Button>
      </div>
    </header>
  )
}
