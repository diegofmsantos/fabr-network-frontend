"use client"

import { useParams } from "next/navigation"
import { PaginaJogo } from "@/components/r27/jogo/PaginaJogo"

export default function Page() {
  const p = useParams()
  const aba = Array.isArray(p.aba) ? p.aba[0] : undefined
  return <PaginaJogo id={String(p.id)} aba={aba} divisao={String(p.divisao)} temporada={String(p.temporada)} />
}
