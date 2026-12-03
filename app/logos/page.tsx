import type { Metadata } from "next"
import { AlertTriangle, ArrowRight, Ban, CheckCircle2, Download, FileDown, Type } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { PageIntro, PageShell } from "@/components/page-shell"
import { Button } from "@/components/ui/button"
import { LINKS } from "@/lib/config"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "ロゴデータ・ダウンロード" }

// Cosmo Base Brand Guideline v1.0「ロゴバリエーション」「ロゴデータの規格と選び方」に準拠
type LogoAsset = {
  file: string
  title: string
  usage: string
  size: string
  recommended?: boolean
  /** 横長は横いっぱい、正方形は高さに合わせて表示 */
  shape: "wide" | "square"
  /** 透過PNGの見本を置く面 */
  previewBg?: string
}

const horizontalLogos: LogoAsset[] = [
  {
    file: "CosmoBase_logo_horizontal_tagline_navy",
    title: "正式ロゴ（Navy）",
    usage: "タグラインあり。すべての場面の第一選択です。迷ったらこのロゴを使ってください。",
    size: "1600×400px",
    recommended: true,
    shape: "wide",
  },
  {
    file: "CosmoBase_logo_horizontal_tagline_white",
    title: "正式ロゴ（White）",
    usage: "白・明るい背景、書類、印刷物に。",
    size: "1600×400px",
    shape: "wide",
  },
  {
    file: "CosmoBase_logo_horizontal_navy",
    title: "タグラインなし",
    usage: "小さく表示してタグラインが読めない場合や、Webのヘッダーなどに。",
    size: "1600×400px",
    shape: "wide",
  },
]

const squareLogos: LogoAsset[] = [
  {
    file: "CosmoBase_logo_vertical_navy",
    title: "縦組み",
    usage: "正方形・縦長の枠、SNS投稿に。",
    size: "640×640px",
    shape: "square",
  },
  {
    file: "CosmoBase_symbol_navy",
    title: "シンボル（Navy）",
    usage: "SNS・Discordのアイコンに。",
    size: "640×640px",
    shape: "square",
  },
  {
    file: "CosmoBase_symbol_transparent",
    title: "シンボル（透過）",
    usage: "ファビコン、写真や色面の上、スタンプに。背景なしのPNGです。",
    size: "640×640px",
    shape: "square",
    previewBg: "bg-[conic-gradient(#d4d4e4_25%,#f4f4fa_0_50%,#d4d4e4_0_75%,#f4f4fa_0)] bg-[length:20px_20px]",
  },
]

const choosingGuide = [
  ["通常", "正式ロゴ（Navy）"],
  ["白・明るい背景", "正式ロゴ（White）"],
  ["横幅が狭い・小さい", "タグラインなし → それでも読めなければシンボル"],
  ["正方形の枠", "縦組み、またはシンボル（Navy）"],
  ["写真・色面の上", "シンボル（透過）。横組みを置く場合は背景色の面ごと配置する"],
] as const

const rules = [
  { level: "必須", title: "提供データの使用", body: "正式ロゴ、またはバリエーションのデータをそのまま配置してください。" },
  { level: "禁止", title: "要素の組み替え", body: "シンボルと文字の位置・大きさを変えて独自のロゴを作らないでください。必要な組み方はバリエーションから選びます。" },
  { level: "禁止", title: "文字の打ち直し", body: "「Cosmo Base」「宇宙を、楽しむ。」を別の書体で組み直してロゴとして使わないでください。" },
  { level: "禁止", title: "形状・色の変更", body: "縦横比の変更、回転、反転、シンボルの色やグラデーションの変更をしないでください。" },
  { level: "禁止", title: "装飾・切り抜き", body: "影・グロー・縁取りを足さないでください。背景ごと角丸や円形に切り抜かないでください（シンボルのみのアイコン化を除く）。" },
  { level: "禁止", title: "余白のトリミング", body: "データの余白はロゴが窮屈に見えないための最小限のスペースです。詰めたり、余白に文字や図形を重ねたりしないでください。" },
  { level: "注意", title: "背景", body: "写真やにぎやかな柄の上には、シンボル（透過）以外を直接置かないでください。横組み・縦組みは背景色の面ごと配置します。" },
] as const

const recommendedUses = [
  "パートナーシップ締結に関するプレスリリースや特設サイトへの掲載",
  "共同開催、または協賛・協力する宇宙イベントの告知ポスター・スライド",
  "コミュニティ連携、学生団体アライアンスの紹介資料へのロゴ配置",
]

export default function LogoDownloadPage() {
  return (
    <PageShell width="wide" backLink={false}>
      <div className="max-w-5xl mx-auto">
        <PageIntro
          title="ロゴデータ・ダウンロード"
          description="Cosmo Baseのパートナー・連携団体の皆様が、広報活動、メディア掲載、イベントタイアップ等で使用できる公式ロゴです。ブランドガイドラインに沿って、提供データをそのままご利用ください。"
        />

        <section className="space-y-6 mb-14">
          <SectionTitle icon={<FileDown className="w-5 h-5 text-primary" />}>横組み（4:1）</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {horizontalLogos.map((logo) => (
              <LogoCard key={logo.file} logo={logo} />
            ))}
          </div>

          <SectionTitle icon={<FileDown className="w-5 h-5 text-primary" />} className="pt-4">
            正方形（1:1）
          </SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {squareLogos.map((logo) => (
              <LogoCard key={logo.file} logo={logo} />
            ))}
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            いずれも画面表示・資料向けの解像度です。大判印刷やグッズ制作には元データ（AI／SVG）からの書き出しが必要なため、下記よりお問い合わせください。
          </p>
        </section>

        <section className="space-y-6 mb-14">
          <SectionTitle>ロゴの選び方</SectionTitle>
          <GlassCard className="p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-secondary/60 text-left">
                  <th scope="col" className="px-4 py-3 font-bold w-2/5">状況</th>
                  <th scope="col" className="px-4 py-3 font-bold">使うロゴ</th>
                </tr>
              </thead>
              <tbody>
                {choosingGuide.map(([situation, logo]) => (
                  <tr key={situation} className="border-t border-border/60">
                    <td className="px-4 py-3 text-muted-foreground align-top">{situation}</td>
                    <td className="px-4 py-3">{logo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </section>

        <section className="space-y-6 mb-14">
          <SectionTitle>使用ルール</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rules.map((rule) => (
              <RuleCard key={rule.title} {...rule} />
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <SectionTitle>あわせてご確認ください</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GlassCard>
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                ご利用いただける場面の例
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed">
                {recommendedUses.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="font-bold shrink-0 text-primary">・</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>

            <GlassCard>
              <h3 className="font-bold flex items-center gap-2 mb-4">
                <Type className="w-5 h-5 text-primary" />
                名称の表記
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed">
                <li>
                  正式名称は <span className="text-foreground font-medium">Cosmo Base</span>（半角スペースあり、C・B は大文字）。初出は「Cosmo Base（コスモベース）」と表記してください。
                </li>
                <li>
                  詰めた「CosmoBase」は、URL・アカウント名・ハッシュタグなどスペースが使えない場所に限ります。
                </li>
                <li>説明の言葉は「宇宙コミュニティ」です。</li>
              </ul>
            </GlassCard>
          </div>
        </section>

        <p className="mt-12 text-center text-sm text-muted-foreground leading-relaxed">
          ガイドラインに記載のない媒体への配置や、元データ（AI／SVG）が必要な場合は
          <a href={LINKS.inquiry} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center ml-1">
            運営チームまでお問い合わせください <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </a>
        </p>
      </div>
    </PageShell>
  )
}

function SectionTitle({ children, icon, className }: { children: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  return (
    <h2 className={cn("text-xl font-bold flex items-center gap-2", className)}>
      {icon ?? <span className="w-1 h-5 bg-primary rounded-full" />}
      {children}
    </h2>
  )
}

function LogoCard({ logo }: { logo: LogoAsset }) {
  const src = `/logos/${logo.file}.png`
  return (
    <GlassCard className="flex flex-col p-5">
      <div
        className={cn(
          "rounded-lg overflow-hidden border border-border/60 flex items-center justify-center",
          logo.shape === "wide" ? "aspect-[4/1]" : "aspect-square",
          logo.previewBg,
        )}
      >
        {/* 余白込みの規格データをそのまま表示する */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={logo.title} className="w-full h-full object-contain" />
      </div>

      <div className="mt-4 flex-1 flex flex-col justify-between gap-4">
        <div>
          <h3 className="font-bold mb-1.5 flex items-center gap-2 flex-wrap">
            {logo.title}
            {logo.recommended && <span className="text-[10px] font-bold bg-cream/15 text-cream px-1.5 py-0.5 rounded">基本</span>}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{logo.usage}</p>
        </div>

        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-secondary/40 border border-border/60">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-xs bg-primary/15 text-primary px-2 py-0.5 rounded">PNG</span>
            <span className="text-xs text-muted-foreground truncate">{logo.size}</span>
          </div>
          <Button asChild size="sm" className="h-8 text-xs shrink-0">
            <a href={src} download={`${logo.file}.png`}>
              <Download className="w-3.5 h-3.5" /> ダウンロード
            </a>
          </Button>
        </div>
      </div>
    </GlassCard>
  )
}

function RuleCard({ level, title, body }: (typeof rules)[number]) {
  const style = {
    必須: { icon: CheckCircle2, color: "text-primary", badge: "bg-primary/15 text-primary" },
    禁止: { icon: Ban, color: "text-destructive", badge: "bg-destructive/15 text-destructive" },
    注意: { icon: AlertTriangle, color: "text-cream", badge: "bg-cream/15 text-cream" },
  }[level]
  const Icon = style.icon
  return (
    <GlassCard className="p-5">
      <h3 className="font-bold flex items-center gap-2 mb-2">
        <Icon className={cn("w-5 h-5 shrink-0", style.color)} />
        {title}
        <span className={cn("ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded", style.badge)}>{level}</span>
      </h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </GlassCard>
  )
}
