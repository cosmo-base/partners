// 送信先・外部リンクの一元管理
// フォームの送信先を変える場合はここだけを書き換える

export const GAS_ENDPOINTS = {
  update: "https://script.google.com/macros/s/AKfycbxuct1PbLjnQmUg9VMjsU6V2BkTmHRDC-mRmOO4CM5v-9d1qYnKdM6peWG6WV9529bb/exec",
  library: "https://script.google.com/macros/s/AKfycby72VihR68Qn9d_4y98g5tP-AdrY0zggdD2sNc86sefGjzmZQkp-NpIc4X_t2X4xqSA/exec",
  event: "https://script.google.com/macros/s/AKfycbxOPo6aPYd8d6da-4YPvTT1miqNX3DdqzHblsR22sFNUaL_kFVH9HRUbVvtCRKvUAriRA/exec",
} as const

export const GOOGLE_FORMS = {
  survey: {
    action: "https://docs.google.com/forms/u/0/d/e/1FAIpQLSdTcDE_jfE8x1ZM2MYI7DiknV1vcpyxfoDNarSYVrLyTCI1Gg/formResponse",
    entries: {
      companyName: "entry.1005591774",
      purpose: "entry.1573186624",
      personalData: "entry.1035314661",
      dataHandling: "entry.620283929",
    },
  },
  member: {
    action: "https://docs.google.com/forms/u/0/d/e/1FAIpQLSd4vMtItQzOYHDkIdYlqIFhOEnEzKUQQsK8D1mD8p_uBVp8Gw/formResponse",
    entries: {
      groupName: "entry.1112089264",
      discord: "entry.87242204",
    },
  },
} as const

export const SUPABASE = {
  url: "https://oqomwuhrvqoozfujgtsj.supabase.co",
  // anon（公開用）キー。権限は Supabase 側のポリシーで制御する
  anonKey:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9xb213dWhydnFvb3pmdWpndHNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ4NDI0NjUsImV4cCI6MjA5MDQxODQ2NX0.ixgdZ-pVn_IB-PpR_yTzP40kVppBVWmuIFIUqC4rFjU",
} as const

/**
 * /admin 用 GAS Web アプリの URL と、Google ログインの OAuth クライアント ID
 * リポジトリには書かず、ビルド時に GitHub の Actions 変数（ADMIN_GAS_URL / GOOGLE_CLIENT_ID）から入れる
 * ※ どちらも公開サイトの JS には含まれる。アクセスの制御は GAS 側のログイン検証で行う
 * ※ GAS のコードはリポジトリに置かず、別に管理する
 */
export const ADMIN_GAS_URL = process.env.NEXT_PUBLIC_ADMIN_GAS_URL ?? ""
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ""

/** この画面が前提とする GAS のバージョン（GAS がこれより古いか、メジャーが違うと /admin に警告が出る） */
export const ADMIN_GAS_VERSION = "3.3.0"

export const LINKS = {
  partnerList: "https://cosmobase.fsif.jp/partners",
  inquiry: "https://cb-member.fsif.jp/CBMD/inquiry/",
  joinForm: "https://cb-member.fsif.jp/partner/join/",
  manageSheet: "https://docs.google.com/spreadsheets/d/1Nbq6rD_PfF1-KdIXqlq4wCVPA6SWITvDroO5eKe42Q4/edit",
  /** FSIF の広報ツール（HP ニュース・X・Instagram・Discord） */
  kouhou: "https://admin.fsif.jp/kouhou/dashboard/",
  /** Cosmo Base の note */
  note: "https://note.com/cosmobase",
} as const

// アップロードの上限（MB）
export const MAX_UPLOAD_MB = 10
