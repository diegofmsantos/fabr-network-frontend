"use client"

import { useParams } from "next/navigation"
import { TabelaTemporada } from "@/components/r27/tabela/TabelaTemporada"

export default function Page() {
  const p = useParams()
  return <TabelaTemporada divisao={String(p.divisao)} temporada={String(p.temporada)} etapa="semifinal-conferencia" />
}
