import type { Metadata } from "next"
import { Noto_Sans_JP, Noto_Serif_JP } from "next/font/google"
import Script from "next/script"
import "./globals.css"

// 基本書体：Noto Sans JP ／ 差し色の書体（キャッチコピー等の一言のみ）：Noto Serif JP
const notoSans = Noto_Sans_JP({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-noto-sans-jp", display: "swap" })
const notoSerif = Noto_Serif_JP({ subsets: ["latin"], weight: ["600"], variable: "--font-noto-serif-jp", display: "swap", preload: false })

const GTM_ID = "GTM-MZM5DKHL"

export const metadata: Metadata = {
  metadataBase: new URL("https://partners.cosmobase.fsif.jp"),
  title: {
    template: "%s | Cosmo Base パートナーページ",
    default: "Cosmo Base パートナーページ",
  },
  description: "Cosmo Base（コスモベース）のパートナーの皆様向けの、各種申請・資料格納・ロゴダウンロードのページです。",
  // パートナー向けページのため検索エンジンに載せない
  robots: { index: false, follow: false },
  // ファビコンはシンボル（透過）、ホーム画面用はシンボル（Navy）
  icons: { icon: "/logos/CosmoBase_symbol_transparent.png", apple: "/logos/CosmoBase_symbol_navy.png" },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" data-scroll-behavior="smooth" className={`${notoSans.variable} ${notoSerif.variable}`} suppressHydrationWarning>
      <head>
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${GTM_ID}');
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
      </body>
    </html>
  )
}
