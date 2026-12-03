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
