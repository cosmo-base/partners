"use client"

import { useEffect, useState } from "react"
import { Loader2, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { Panel, inputClass } from "./ui"

/** 管理シートの「admin_設定」タブの項目を変える（確認文書の差出人・投稿文の運営紹介など） */
export function SettingsPage() {
  const { data, run, saving } = useAdmin()
  const settings = data?.settings
  const [values, setValues] = useState<Record<string, string>>({})
  // 読み込み直したら（保存後も）シートの値に合わせる
  useEffect(() => {
    if (settings) setValues(Object.fromEntries(settings.map((s) => [s.key, s.value])))
  }, [settings])

  const changed = (settings ?? []).filter((s) => (values[s.key] ?? "") !== s.value)
  const save = () => {
    if (!changed.length) return
    run({ action: "setSettings", values: Object.fromEntries(changed.map((s) => [s.key, values[s.key] ?? ""])) }).catch(() => {})
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">設定</h1>
        <p className="text-sm text-muted-foreground mt-1">
          管理シートの「admin_設定」タブに保存します（シートで直接直しても同じです）。「締結の確認・投稿文」で下書きを作るときに使います。
        </p>
      </div>
      {!settings ? (
        <Panel title="文面">
          <p className="text-sm text-muted-foreground">GAS を 2.9.0 以降にすると、ここで変えられるようになります。</p>
        </Panel>
      ) : (
        <Panel
          title="文面"
          aside={changed.length > 0 && <span className="text-xs text-cream">未保存の変更 {changed.length}件</span>}
        >
          <div className="space-y-5">
            {settings.map((s) => (
              <label key={s.key} className="block space-y-1.5">
                <span className="block text-sm font-bold">{s.key}</span>
                <span className="block text-xs text-muted-foreground">{s.note}</span>
                <textarea
                  className={cn(inputClass, "h-auto min-h-20 py-2 leading-relaxed resize-y")}
                  rows={Math.min(16, Math.max(3, (values[s.key] ?? "").split("\n").length + 1))}
                  value={values[s.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))}
                />
              </label>
            ))}
            <div className="flex items-center gap-3">
              <Button onClick={save} disabled={saving || changed.length === 0}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                保存
              </Button>
              {changed.length > 0 && (
                <Button variant="ghost" size="sm" disabled={saving} onClick={() => setValues(Object.fromEntries(settings.map((s) => [s.key, s.value])))}>
                  元に戻す
                </Button>
              )}
            </div>
          </div>
        </Panel>
      )}
    </div>
  )
}
