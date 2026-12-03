import Image from "next/image"
import Link from "next/link"
import { Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LINKS } from "@/lib/config"
import logoImg from "../public/images/cosmo-base-logo.png"

export function Header() {
  return (
    <header className="relative z-10 border-b border-border/50 bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4">
        <Link href="/" aria-label="パートナーページ トップへ" className="flex items-center gap-3 min-w-0">
          <Image src={logoImg} alt="Cosmo Base" className="h-10 md:h-12 w-auto" priority />
          <span className="hidden sm:inline text-xs font-semibold tracking-wider text-muted-foreground border-l border-border/60 pl-3">
            PARTNERS
          </span>
        </Link>
        <Button asChild variant="outline" className="gap-2 border-border/50 hover:bg-secondary/50 shrink-0">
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
