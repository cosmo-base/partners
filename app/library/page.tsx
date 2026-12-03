import type { Metadata } from "next"
import { PageShell } from "@/components/page-shell"
import { LibraryForm } from "./_components/library-form"

export const metadata: Metadata = { title: "Cosmo Base Library 資料格納" }

export default function Page() {
  return (
    <PageShell title="Cosmo Base Library 資料格納" description="Cosmo Base Libraryに格納する資料の情報を入力し、ファイルをアップロードしてください。">
      <LibraryForm />
    </PageShell>
  )
}
