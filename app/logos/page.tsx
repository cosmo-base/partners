import type { Metadata } from "next"
import { ArrowRight, CheckCircle2, Download, FileDown, ShieldAlert } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { PageIntro, PageShell } from "@/components/page-shell"
import { Button } from "@/components/ui/button"
import { LINKS } from "@/lib/config"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "ロゴデータ・ダウンロード" }

const logoAssets = [
  {
    id: "CB_main",
    title: "メインロゴ（フルカラー）",
    description: "Webサイトや印刷物など、最も優先的に使用する標準のロゴです。",
    previewBg: "bg-secondary/20",
    formats: [{ type: "PNG", size: "1658×348 px", path: "/CosmoBase.png" }],
  },
  {
    id: "CB_icon",
    title: "シンボルマーク（アイコン）",
    description: "SNSのアイコンや、正方形・円形の限られた領域で使用します。",
    previewBg: "bg-secondary/20",
    formats: [{ type: "PNG", size: "528×522 px", path: "/CB_icon.png" }],
  },
  {
    id: "CB_white",
    title: "メインロゴ（白抜きモノトーン）",
    description: "暗い背景や、宇宙の背景画像の上に重ねて使用します。",
    previewBg: "bg-neutral-950",
    formats: [{ type: "PNG", size: "1658×348 px", path: "/images/cosmo-base-logo.png" }],
  },
] as const

const recommended = [
  "パートナーシップ締結に関するプレスリリースや特設サイトへの掲載",
  "共同開催、または協賛・協力する宇宙イベントの告知ポスター・スライド",
  "コミュニティ連携、学生団体アライアンスの紹介資料へのマーク配置",
]

const prohibited = [
  "ロゴの縦横比の変更、変形、回転、一部分のみの切り出し",
  "指定色以外のカラーへの変更、過度なグラデーション・影エフェクトの追加",
  "ロゴの周囲に十分な余白（アイソレーション）を確保しない配置",
]

export default function LogoDownloadPage() {
  return (
    <PageShell width="wide" backLink={false}>
      <div className="max-w-5xl mx-auto">
        <PageIntro
          title="ロゴデータ・ダウンロード"
          description="Cosmo Baseのパートナー・連携団体の皆様が、広報活動、メディア掲載、イベントタイアップ等で使用できる公式ロゴです。下記のガイドラインに沿ってご利用ください。"
        />
        <section className="space-y-6 mb-14">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FileDown className="w-5 h-5 text-primary" />
            公式ロゴ一覧
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {logoAssets.map((logo) => (
              <GlassCard key={logo.id} className="flex flex-col">
                <div className={cn("w-full h-36 rounded-xl flex items-center justify-center p-6 border border-border/20", logo.previewBg)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.formats[0].path} alt={logo.title} className="max-w-full max-h-full object-contain" />
                </div>

                <div className="mt-4 flex-1 flex flex-col justify-between gap-5">
                  <div>
                    <h3 className="font-bold text-lg mb-1.5">{logo.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{logo.description}</p>
                  </div>

                  <div className="space-y-2">
                    {logo.formats.map((format) => (
                      <div key={format.type} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-secondary/30 border border-border/40">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">{format.type}</span>
                          <span className="text-xs text-muted-foreground">{format.size}</span>
                        </div>
                        <Button asChild size="sm" variant="ghost" className="h-8 text-xs hover:text-primary hover:bg-primary/10">
                          <a href={format.path} download={`${logo.id}.${format.type.toLowerCase()}`}>
                            <Download className="w-3.5 h-3.5" /> ダウンロード
                          </a>
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <span className="w-1 h-5 bg-primary rounded-full" />
            使用ガイドライン
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GuidelineCard tone="ok" title="推奨される使用例" items={recommended} />
            <GuidelineCard tone="ng" title="禁止事項" items={prohibited} />
          </div>
        </section>

        <p className="mt-12 text-center text-sm text-muted-foreground leading-relaxed">
          ガイドラインに記載のない媒体への配置や、別形式・高解像度のデータが必要な場合は
          <a href={LINKS.inquiry} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center ml-1">
            運営チームまでお問い合わせください <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </a>
        </p>
      </div>
    </PageShell>
  )
}

function GuidelineCard({ tone, title, items }: { tone: "ok" | "ng"; title: string; items: string[] }) {
  const Icon = tone === "ok" ? CheckCircle2 : ShieldAlert
  const color = tone === "ok" ? "text-emerald-400" : "text-red-400"
  return (
    <GlassCard className={cn("border-l-4", tone === "ok" ? "border-l-emerald-500" : "border-l-red-500")}>
      <h3 className="font-bold flex items-center gap-2 mb-4">
        <Icon className={cn("w-5 h-5", color)} />
        {title}
      </h3>
      <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className={cn("font-bold shrink-0", color)}>・</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </GlassCard>
  )
}
