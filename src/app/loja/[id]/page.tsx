"use client"

import { use } from "react"
import { ProdutoLoja } from "@/components/r27/loja/Loja"

export default function ProdutoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <ProdutoLoja id={Number(id)} />
}
