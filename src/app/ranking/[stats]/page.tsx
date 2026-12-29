"use client"

import { Suspense } from "react"
import { RankingStats } from "@/components/r27/ranking/Rankings"
import { Loading } from "@/components/ui/Loading"

export default function Page() {
  return <Suspense fallback={<Loading />}><RankingStats times={false} /></Suspense>
}
