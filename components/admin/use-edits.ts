import { useState } from "react"

/**
 * シートの値（base）に、まだ保存していない変更だけを重ねて持つ入力欄。
 * ほかの欄の保存や読み直しで base が変わっても、書きかけの項目は残り、触っていない項目だけ新しい値になる
 */
export function useEdits(base: Record<string, string>) {
  const [edits, setEdits] = useState<Record<string, string>>({})
  const changed = Object.fromEntries(Object.entries(edits).filter(([k, v]) => v !== (base[k] ?? "")))
  return {
    values: { ...base, ...changed },
    changed,
    dirty: Object.keys(changed).length > 0,
    set: (key: string, value: string) => setEdits((e) => ({ ...e, [key]: value })),
    reset: () => setEdits({}),
    /** 保存できた項目を書きかけから外す（保存している間に書き足した項目は残す） */
    saved: (sent: Record<string, string>) => setEdits((e) => Object.fromEntries(Object.entries(e).filter(([k, v]) => sent[k] !== v))),
  }
}
