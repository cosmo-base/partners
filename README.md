# Cosmo Base パートナーページ

https://partners.cosmobase.fsif.jp

Cosmo Baseパートナー向けの各種申請フォーム・ロゴダウンロードページ。
Next.js の静的書き出し（`output: 'export'`）を GitHub Pages で配信している。

| パス | 内容 | 送信先 |
| --- | --- | --- |
| `/` | トップ（各ページへの入口） | – |
| `/update/` | パートナー情報修正 | GAS ＋ Supabase(`logos`) |
| `/library/` | CBL 資料格納 | GAS ＋ Supabase(`library`) |
| `/event/` | イベント登壇・PR申請 | GAS |
| `/survey/` | アンケート確認依頼 | Googleフォーム |
| `/member/` | メンバー（Discord）申請 | Googleフォーム |
| `/logos/` | ロゴダウンロード | – |

パートナー新規申請（`/partner/join/`）は member_only（cb-member.fsif.jp）側に残している。

## /admin（FSIF パートナー連携室向け）

「Cosmo Base パートナー連携マニュアル v3.0」の業務フロー（受付 → 審査 → 締結 → 制作 → 原稿確認 → 公表）を、管理シートを読み書きしながら進める画面。

- ダッシュボード：工程ごとの件数、期限超過・3日以内の期限・上長確認待ち、団体一覧（絞り込み・検索）、団体の追加
- 団体の詳細：工程ごとの「次にやること」と操作ボタン、期限、日付・進捗の記録、情報公開タブのチェック、担当者用チェックリスト（p.21・p.24）、メール文面（p.11・12・20）のコピー、対応履歴
- 対応履歴：admin からの操作とメモの一覧

データは GAS 経由で管理シートに保存する。**GAS のコードはリポジトリに置かない**（`.gitignore` で `gas/`・`*.gs` を除外）。
GAS の `VERSION` と `lib/config.ts` の `ADMIN_GAS_VERSION` はメジャーを合わせる（ずれると /admin に警告が出る）。

**Google ログイン必須。** /admin で Google ログインし、GAS が ID トークンを検証する。通すのは「管理シートの編集者」と、GAS のスクリプト プロパティ `ALLOWED_EMAILS` に書いたアドレスだけ。

設定値はリポジトリに書かず、GitHub の Settings → Secrets and variables → Actions → **Variables** に登録する（ビルド時に埋め込む）。

| 変数 | 中身 |
|---|---|
| `ADMIN_GAS_URL` | GAS の Web アプリの URL（…/exec） |
| `GOOGLE_CLIENT_ID` | OAuth クライアント ID（…apps.googleusercontent.com） |

OAuth クライアントの「承認済みの JavaScript 生成元」に `https://partners.cosmobase.fsif.jp`（ローカルで試すなら `http://localhost:3000` も）を入れる。
ローカルでは `.env.local` に `NEXT_PUBLIC_ADMIN_GAS_URL` と `NEXT_PUBLIC_GOOGLE_CLIENT_ID` を書く。

## 開発

```bash
npm install
npm run dev
```

## ブランド

「Cosmo Base Brand Guideline v1.0」に準拠している。

- 色：Cosmo Navy／Star White／Sky Blue／Moon Cream／Ocean Blue（`app/globals.css` 冒頭）
- 書体：Noto Sans JP（基本）、Noto Serif JP（トップの見出しのみ）
- ロゴ：`public/logos/` にガイドラインのファイル名で配置（Ocean・Black は掲載しない）
  - ヘッダー：タグラインなし／トップ：正式ロゴ（Navy）／ファビコン：シンボル（透過）
- フッターに（運営：FSIF）を記載

## よく触る場所

- 送信先URL・Googleフォームの entry ID・外部リンク：`lib/config.ts`
- イベントの候補日（除外日・リアルイベント）：`app/event/_components/event-form.tsx` 冒頭
- フォーム部品（入力欄・ファイル選択・エラー表示など）：`components/form/fields.tsx`

`main` に push すると GitHub Actions でビルド・デプロイされる。
