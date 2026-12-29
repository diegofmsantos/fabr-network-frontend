"use client"

import { Suspense } from "react"
import { useParams } from "next/navigation"
import { PaginaTime } from "@/components/r27/time/PaginaTime"
import { Loading } from "@/components/ui/Loading"

export default function Page() {
  const params = useParams()
  const time = Array.isArray(params.time) ? params.time[0] : String(params.time ?? '')
  return (
    <Suspense fallback={<Loading />}>
      <PaginaTime param={time} />
    </Suspense>
  )
}
