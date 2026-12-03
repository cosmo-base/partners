export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-border/60 bg-navy py-6">
      <div className="container mx-auto px-4 text-center space-y-1">
        <p className="text-xs text-muted-foreground">宇宙世代を共に創るパートナーの皆様へ</p>
        <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} Cosmo Base</p>
        <p className="text-xs text-muted-foreground/80">（運営：FSIF）</p>
      </div>
    </footer>
  )
}
