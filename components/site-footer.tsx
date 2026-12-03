export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-border/50 bg-background/80 backdrop-blur-sm py-6">
      <div className="container mx-auto px-4 text-center">
        <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} Cosmo Base. All rights reserved.</p>
        <p className="text-xs text-muted-foreground mt-1">宇宙世代を共に創るパートナーの皆様へ</p>
      </div>
    </footer>
  )
}
