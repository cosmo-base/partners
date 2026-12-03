import type { Metadata } from "next"
import Image from "next/image"
import { ClipboardList, Download, FileEdit, FolderUp, Mic, Users } from "lucide-react"
import { FormCard } from "@/components/form-card"
import { PageShell } from "@/components/page-shell"
import officialLogo from "../public/logos/CosmoBase_logo_horizontal_tagline_navy.png"

export const metadata: Metadata = {
  title: { absolute: "Cosmo Base パートナーページ" },
}

const formCards = [
  {
    title: "パートナー情報修正",
    description: "登録済み情報の修正・更新が必要な場合はこちらから申請してください。",
    href: "/update/",
    icon: FileEdit,
  },
  {
    title: "CBL（Cosmo Base Library）資料格納",
    description: "パートナー様の資料をCosmo Base Libraryにアップロードいただけます。",
    href: "/library/",
    icon: FolderUp,
  },
  {
    title: "イベント登壇・イベントPR申請",
    description: "Cosmo Base主催オンラインイベントへの登壇希望やPR掲載のお申し込みはこちらから。",
    href: "/event/",
    icon: Mic,
  },
  {
    title: "アンケート確認・市場調査内容確認依頼",
    description: "参加者に対するアンケートや市場調査の内容確認のご依頼はこちらからお願いします。",
    href: "/survey/",
    icon: ClipboardList,
  },
  {
    title: "メンバー申請",
    description: "Discordのパートナー限定チャンネルにご招待します。こちらのフォームより申請をお願いします。",
    href: "/member/",
    icon: Users,
  },
  {
    title: "ロゴデータ・ダウンロード",
    description: "広報活動、メディア掲載、イベントタイアップ等で使用できるCosmo Base公式ロゴです。",
    href: "/logos/",
    icon: Download,
  },
]

export default function PartnerDashboard() {
  return (
    <PageShell backLink={false} width="wide">
      {/* トップは正式ロゴ（タグラインあり・Navy）。ロゴ地と背景が同じ色なので面ごと馴染む */}
      <div className="text-center mb-10 md:mb-14">
        <Image src={officialLogo} alt="Cosmo Base 宇宙を、楽しむ。" className="w-full max-w-md mx-auto h-auto" priority />
        <h1 className="mt-2 font-serif text-3xl md:text-4xl font-semibold tracking-wide text-balance">パートナーページ</h1>
        <p className="mt-3 text-muted-foreground">各種申請・資料の格納・ロゴのダウンロードはこちらから。</p>
      </div>

      <section className="max-w-5xl mx-auto">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <span className="w-1 h-6 bg-primary rounded-full" />
          各種申請・ダウンロード
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          {formCards.map((card) => (
            <FormCard key={card.href} {...card} />
          ))}
        </div>
      </section>
    </PageShell>
  )
}
