import Link from "next/link"
import { PageShell } from "@/components/page-shell"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <PageShell backLink={false}>
      <div className="text-center py-20">
        <p className="text-6xl font-bold text-primary/70 mb-4">404</p>
        <h1 className="text-2xl font-bold mb-3">ページが見つかりません</h1>
        <p className="text-muted-foreground mb-8">URLが変更されたか、ページが削除された可能性があります。</p>
        <Button asChild>
          <Link href="/">パートナーページへ</Link>
        </Button>
      </div>
    </PageShell>
  )
}
