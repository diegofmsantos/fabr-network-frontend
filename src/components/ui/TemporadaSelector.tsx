/**
 * TemporadaSelector.tsx — seletor de liga do cabeçalho mobile.
 * Lista 2026/2025 (banco) e as edições históricas, agrupadas por ano.
 */
"use client"

import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { ANOS_SELETOR, ligasDoAno, type OpcaoLiga } from '@/utils/historico'

interface Props {
  className?: string
}

const valor = (o: OpcaoLiga) => (o.tipo === 'hist' ? `h|${o.ano}|${o.slug}` : `d|${o.temporada}|${o.divisao}`)
const rotulo = (o: OpcaoLiga) => (o.tipo === 'db' ? `${o.divisao} — ${o.temporada}` : `${o.nome} ${o.ano}`)

export function TemporadaSelector({ className = '' }: Props) {
  const { ligas, ehAtiva, escolher, indice } = useLigaAtiva()
  const todas = ANOS_SELETOR.map((ano) => ({ ano, ligas: ligasDoAno(ano, indice) }))
  const atual = ligas.find(ehAtiva)

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    for (const g of todas) {
      const o = g.ligas.find((l) => valor(l) === e.target.value)
      if (o) { escolher(o); return }
    }
  }

  return (
    <select
      aria-label="Selecionar liga e temporada"
      value={atual ? valor(atual) : 'd|2026|D1'}
      onChange={handleChange}
      className={`bg-[#373740] text-white text-sm font-bold italic rounded-md px-3 py-1.5 border border-black focus:outline-none focus:ring-2 focus:ring-[#63E300] cursor-pointer max-w-[190px] ${className}`}
    >
      {todas.map((g) => (
        <optgroup key={g.ano} label={g.ano}>
          {g.ligas.map((l) => (
            <option key={valor(l)} value={valor(l)}>
              {rotulo(l)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}
