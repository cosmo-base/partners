"use client"

import Link from "next/link"
import { useState } from "react"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAdmin } from "./admin-provider"
import { partnerHref } from "./dashboard"
import { Panel, inputClass } from "./ui"

export function LogList() {
  const { data } = useAdmin()
  const [query, setQuery] = useState("")
  const logs = (data?.logs ?? []).filter((l) => !query || `${l.団体名} ${l.操作} ${l.内容} ${l.操作者 ?? ""}`.includes(query))
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">対応履歴</h1>
        <p className="text-sm text-muted-foreground mt-1">admin からの操作と、手で残したメモの記録です（新しい順・最新100件。それより前は管理シートの admin_履歴 タブで見られます）。</p>
      </div>
      <Panel aside={<span className="text-xs text-muted-foreground">{logs.length}件</span>} title="すべての団体">
        <div className="relative mb-4">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input className={cn(inputClass, "pl-9")} placeholder="団体名・操作・内容・操作者で検索" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">履歴はありません</p>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-medium w-36">日時</th>
                  <th className="py-2 pr-3 font-medium">団体名</th>
                  <th className="py-2 pr-3 font-medium">操作</th>
                  <th className="py-2 pr-3 font-medium">内容</th>
                  <th className="py-2 font-medium">操作者</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l, i) => (
                  <tr key={`${l.日時}-${i}`} className="border-b border-border/50 last:border-0 align-top">
                    <td className="py-2 pr-3 text-muted-foreground tabular-nums whitespace-nowrap">{l.日時}</td>
                    <td className="py-2 pr-3">
                      <Link href={partnerHref(l.団体名)} className="hover:text-primary hover:underline">
                        {l.団体名}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 font-bold whitespace-nowrap">{l.操作}</td>
                    <td className="py-2 pr-3 text-muted-foreground break-all">{l.内容}</td>
                    <td className="py-2 text-xs text-muted-foreground break-all">{l.操作者}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
