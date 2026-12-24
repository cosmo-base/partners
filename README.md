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

パートナー新規申請（`/partner_join/`）は member_only（cb-member.fsif.jp）側に残している。

## /admin（FSIF パートナー連携室向け）

「Cosmo Base パートナー連携マニュアル v3.0」の業務フロー（受付 → 審査 → 締結 → 制作 → 原稿確認 → 公表）を、管理シートを読み書きしながら進める画面。

- ダッシュボード：今日やること（期限超過・3日以内の期限・上長確認待ちを団体ごとに1行）、工程ごとの件数、団体一覧（絞り込み・検索）、団体の追加
- 団体の詳細：工程ごとの「次にやること」と操作ボタン、期限、日付・進捗の記録、情報公開タブのチェック、担当者用チェックリスト（p.21・p.24 を /admin の手順に合わせたもの）、メール文面（p.11・12・14・18・20）のコピー、対応履歴（その団体の最新30件）
- 対応履歴：admin からの操作とメモの一覧（最新100件）
- 設定：確認文書の差出人・投稿文の運営紹介など（管理シートの admin_設定 タブ）、Discord 招待リンクの在庫（admin_招待リンク タブ。LaBot で作ったリンクを貼り付けて足し、団体に1本ずつ割り当てる）
- フォームの回答：パートナー申請・修正・イベント登壇申請・CBL資料（団体ページとダッシュボード）
- 締結の確認・投稿文：パートナー申請の回答から「パートナー締結に関する確認」と各アカウントの投稿文を差し込みで作り、団体の Drive フォルダに Google ドキュメントと締結告知画像①②（雛形のスライドにロゴを差し込む。1枚ずつ）を作る。団体フォルダを用意するときに申請のロゴを保存する（`lib/admin/announcement.ts`）
  - 作った確認文書は「ドキュメントを読み込む」で画面に出し、直して「ドキュメントに保存」で同じドキュメントに書き戻す（変えた行だけ）。項目ごとにコピーでき、PDF も出せる
- 団体の詳細は、いまの工程で使う欄だけを開いて出す（`components/admin/sections.tsx` の `OPEN_AT`）。「次にやること」のボタンから、使う欄を開いて移動できる
- 公表の作業：note の記事 URL の記録、FSIF・CB HP のパートナー一覧（別のスプレッドシート）への1行追加・掲載済みの行の修正、CB パートナーページの CBP.png と HP 用ロゴ（`id.png`）の GitHub へのコミット、広報ツールへのリンク（`lib/admin/publish.ts`）

データは GAS 経由で管理シートに保存する。**GAS のコードはリポジトリに置かない**（`.gitignore` で `gas/`・`*.gs` を除外）。
GAS の `VERSION` は `lib/config.ts` の `ADMIN_GAS_VERSION` 以上・同じメジャーにする（GAS が古いと /admin に警告が出る）。

**ログインは FSIF のツールと共通。** /admin で Google ログインすると、GAS（`startSession`）が ID トークンを検証して7日もつセッションを返す（GAS の `FsifSession.gs`。秘密はスクリプト プロパティ `SESSION_SECRET`、自動で作る）。画面は localStorage `cb-admin-session` に置くので、再読み込み・別のタブでもログインしたまま（ログアウトはポータルとは別）。
FSIF Portal のツールの「開く」から来たときは、URL の `#fsif_ticket=…`（Access Manager が出す引換券）でログインし、Google の画面は出ない。

使える人は **FSIF の Access Manager** で決める（GAS のスクリプト プロパティ `ACCESS_GAS_URL`・`ACCESS_TOOL_ID`・`ACCESS_TOOL_KEY` がそろっているとき。役割の種類は問わない。付け外しは最大5分で反映）。
3つがそろうまでは、これまでどおり「管理シートの編集者」と `ALLOWED_EMAILS` に書いたアドレスを通す。
古い GAS（`startSession` が無い）のときは、画面は以前と同じく ID トークン（約1時間）をそのまま使う。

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
