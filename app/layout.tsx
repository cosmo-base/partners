import type { Metadata } from "next"
import Script from "next/script"
import "./globals.css"

const GTM_ID = "GTM-MZM5DKHL"

export const metadata: Metadata = {
  metadataBase: new URL("https://partners.cosmobase.fsif.jp"),
  title: {
    template: "%s | Cosmo Base パートナーページ",
    default: "Cosmo Base パートナーページ",
  },
  description: "Cosmo Baseパートナーの皆様向けの各種申請・資料格納・ロゴダウンロードページです。",
  // パートナー向けページのため検索エンジンに載せない
  robots: { index: false, follow: false },
  icons: { icon: "/CB_icon.png", apple: "/CB_icon.png" },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" data-scroll-behavior="smooth" suppressHydrationWarning>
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
