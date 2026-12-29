"use client"

import { Suspense } from "react"
import { CompareJogadores } from "@/components/r27/compare/Compare"
import { Loading } from "@/components/ui/Loading"

export default function Page() {
  return <Suspense fallback={<Loading />}><CompareJogadores /></Suspense>
}
