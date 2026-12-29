"use client"

import { Suspense } from "react"
import { Redzone } from "@/components/r27/redzone/Redzone"
import { Loading } from "@/components/ui/Loading"

export default function Page() {
  return <Suspense fallback={<Loading />}><Redzone compactos /></Suspense>
}
