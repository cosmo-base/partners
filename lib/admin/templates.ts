import { LINKS } from "@/lib/config"
import { ANNOUNCE_LINKS, PARTNER_PAGE_GUIDE, PUBLISH_TIME } from "./announcement"
import { addDays, formatJa, parseDate } from "./model"

// パートナー連携マニュアル v3.0 p.11・12・20 の文面例と、p.14・18 の項目から作った承認通知・原稿確認依頼
// ※ 文面は例。状況に合わせて書き換えてよい

const SIGNATURE = `Cosmo Base 運営事務局
パートナー連携室`

export type MailTemplate = { key: string; title: string; when: string; subject: string; body: string; page: string }

export function additionalInfoMail(name: string, missing: string): MailTemplate {
  return {
    key: "additional",
    title: "追加情報の確認",
    when: "申請内容に不足があるとき",
    page: "p.11",
    subject: "【Cosmo Base】パートナー申請に関するお願い",
    body: `${name} ご担当者様

このたびはCosmo Baseパートナーにお申し込みいただき、ありがとうございます。
申請内容を確認したところ、以下の情報が不足しておりました。

${(missing.trim() || "【不足している項目を具体的に記載】").split("\n").map((l) => `・${l.replace(/^・/, "")}`).join("\n")}

お手数ですが、上記をご記入のうえ、下記フォームより再度ご申請いただけますでしょうか。
申請フォーム：${LINKS.joinForm}

${SIGNATURE}`,
  }
}

export function rejectionMail(name: string): MailTemplate {
  return {
    key: "rejection",
    title: "不承認",
    when: "審査の結果、締結を見送るとき（理由は原則書かない）",
    page: "p.12",
    subject: "【Cosmo Base】パートナー申請の審査結果について",
    body: `${name} ご担当者様

このたびはCosmo Baseパートナーにお申し込みいただき、誠にありがとうございます。
慎重に検討した結果、今回はパートナー締結を見送らせていただくこととなりました。

ご期待に沿えず恐縮ですが、何卒ご理解賜りますようお願い申し上げます。
今後のご活動の発展をお祈り申し上げます。

${SIGNATURE}`,
  }
}

export function reminderMail(name: string, sentAt: string, before: string, after: string): MailTemplate {
  const afterDate = parseDate(after)
  const cutoff = afterDate ? `${formatJa(addDays(afterDate, -1), false)} 18:00` : "【変更後の前日】18:00"
  const sent = parseDate(sentAt)
  return {
    key: "reminder",
    title: "催促・公表日の変更",
    when: "期限までに承認がなく、初めて公表日を延ばしたとき",
    page: "p.20",
    subject: "【Cosmo Base】掲載原稿のご確認状況について",
    body: `${name} ご担当者様

${sent ? `${sent.getMonth() + 1}月${sent.getDate()}日` : "【MM月DD日】"}にお送りした掲載原稿について、ご確認の状況はいかがでしょうか。

ご承認をいただくまで公表は行わないため、公表予定日を下記のとおり変更いたしました。
■ 変更前：${before ? `${formatJa(before, false)} ${PUBLISH_TIME}` : "【YYYY年MM月DD日】"}
■ 変更後：${after ? `${formatJa(after, false)} ${PUBLISH_TIME}` : "【YYYY年MM月DD日】"}
■ 新しいご確認期限：${cutoff}

お忙しいところ恐れ入りますが、ご確認のうえご返信いただけますと幸いです。

${SIGNATURE}`,
  }
}

/** 承認通知・原稿確認依頼（確認用 PDF を添付して送る）。p.14 の連絡事項と p.18 の承認のご案内を入れる */
export function approvalMail(name: string, signDate: string, publishDate: string, discordInvite: string): MailTemplate {
  const publish = parseDate(publishDate)
  const cutoff = publish ? `${formatJa(addDays(publish, -1), false)} 18:00` : "【公表予定日の前日】18:00"
  return {
    key: "approval",
    title: "承認通知・原稿確認依頼",
    when: "承認後、確認用 PDF（「締結の確認・投稿文」で作ったドキュメントを PDF にしたもの）ができたとき。PDF を添付する",
    page: "p.14・18",
    subject: "【Cosmo Base】パートナー締結のご連絡と掲載原稿のご確認のお願い",
    body: `${name} ご担当者様

このたびはCosmo Baseパートナーにお申し込みいただき、誠にありがとうございます。
審査の結果、パートナーとして締結させていただくこととなりましたので、ご連絡いたします。

■ 締結日：${signDate ? formatJa(signDate, false) : "【YYYY年MM月DD日】"}
■ 公表予定日：${publishDate ? `${formatJa(publishDate, false)} ${PUBLISH_TIME}` : "【YYYY年MM月DD日】"}
公表日はCosmo Baseからのご提案です。ご都合が悪い場合はお知らせください。

■ パートナー団体専用ページ
${ANNOUNCE_LINKS.partnerPage}
${PARTNER_PAGE_GUIDE}

■ 貴団体経由のDiscord招待リンク
${discordInvite.trim() || "【招待リンク】"}
団体内で共有していただいて構いません。Cosmo Baseを紹介いただく際にもご活用ください。

■ Ohsumi
FSIFのツール「Ohsumi」を、パートナー特典としてご利用いただけます。
https://ohsumi.fsif.jp/
ご利用を希望される場合は、本メールにご返信ください。

■ パートナー特典
コミュニティでの宣伝、Cosmo Base Libraryへの資料の格納、Ohsumiのご利用をいただけます。
また、Cosmo Baseの新しいコンテンツ公開時には、告知へのご協力をお願いできますと幸いです。
※契約書の取り交わしは行っておりません。

【掲載原稿のご確認のお願い】
公表に先立ち、添付のPDF（【${name}】パートナー締結の各種投稿の確認）にて、FSIF HP・Cosmo Base noteに掲載する原稿と、各SNSの投稿文・画像をご確認ください。
SNSの投稿文と画像も、このままの内容で使用する予定です。変更をご希望の場合はお知らせください。

■ ご確認期限：${cutoff}
■ ご承認いただける場合：本メールに「承認します」とご返信ください。
■ 修正をご希望の場合：該当箇所と修正内容を本メールへのご返信でお知らせください。
期限までにご返信がない場合は、ご承認をいただけるまで公表日を1日ずつ延期いたします。
追記したい文章などもお気軽にお知らせください。

今後ともどうぞよろしくお願いいたします。

${SIGNATURE}`,
  }
}
