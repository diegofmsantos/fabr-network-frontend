"use client"

import { useParams } from "next/navigation"
import { PaginaJogador } from "@/components/r27/jogador/PaginaJogador"

export default function Page() {
  const p = useParams()
  return <PaginaJogador timeSlug={String(p.time ?? '')} jogadorSlug={String(p.jogador ?? '')} />
}
