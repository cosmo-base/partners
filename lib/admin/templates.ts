import { LINKS } from "@/lib/config"
import { addDays, formatJa, parseDate } from "./model"

// パートナー連携マニュアル v3.0 p.11・12・20 の文面例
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
■ 変更前：${before ? formatJa(before, false) : "【YYYY年MM月DD日】"}
■ 変更後：${after ? formatJa(after, false) : "【YYYY年MM月DD日】"}
■ 新しいご確認期限：${cutoff}

お忙しいところ恐れ入りますが、ご確認のうえご返信いただけますと幸いです。

${SIGNATURE}`,
  }
}
