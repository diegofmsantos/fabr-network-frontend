"use client"

import { Suspense } from "react"
import { RankingHistoriaPage } from "@/components/r27/ranking/RankingHistoria"
import { Loading } from "@/components/ui/Loading"

export default function Page() {
  return <Suspense fallback={<Loading />}><RankingHistoriaPage /></Suspense>
}
