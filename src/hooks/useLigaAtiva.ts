"use client"

import { usePathname, useRouter } from 'next/navigation'
import { useTemporadaStore, LIGA_PADRAO } from '@/stores/temporadaStore'
import { ligasDoAno, urlTabelaHistorica, useIndiceHistorico, type OpcaoLiga } from '@/utils/historico'

/** Liga ativa (banco ou histórico) e ações para trocá-la. */
export function useLigaAtiva() {
  const router = useRouter()
  const pathname = usePathname()
  const temporada = useTemporadaStore((s) => s.temporada)
  const divisao = useTemporadaStore((s) => s.divisao)
  const historico = useTemporadaStore((s) => s.historico)
  const hasHydrated = useTemporadaStore((s) => s.hasHydrated)
  const setLiga = useTemporadaStore((s) => s.setLiga)
  const setHistorico = useTemporadaStore((s) => s.setHistorico)
  const { data: indice } = useIndiceHistorico()

  const hist = hasHydrated ? historico : null
  const temp = hasHydrated ? temporada : LIGA_PADRAO.temporada
  const div = hasHydrated ? divisao : LIGA_PADRAO.divisao
  const ano = hist ? hist.ano : temp

  const ehAtiva = (o: OpcaoLiga) =>
    o.tipo === 'hist' ? !!hist && hist.ano === o.ano && hist.slug === o.slug : !hist && o.divisao === div && o.temporada === temp

  const tabelaUrl = hist ? urlTabelaHistorica(hist.ano, hist.slug) : `/tabela/${div.toLowerCase()}/${temp}/temporada-regular`

  const escolher = (o: OpcaoLiga) => {
    if (o.tipo === 'hist') setHistorico({ ano: o.ano, slug: o.slug })
    else setLiga({ divisao: o.divisao, temporada: o.temporada, label: `${o.divisao} — ${o.temporada}` })

    // na Tabela, leva para a tabela da liga escolhida
    if (pathname?.startsWith('/tabela/')) {
      if (o.tipo === 'hist') {
        router.push(urlTabelaHistorica(o.ano, o.slug))
      } else {
        const partes = pathname.split('/')
        // rota do banco: mantém a etapa; vindo do histórico: volta à temporada regular
        const etapa = partes[2] !== 'historico' && partes.length >= 5 && partes[4] !== 'jogo' ? partes[4] : 'temporada-regular'
        router.push(`/tabela/${o.divisao.toLowerCase()}/${o.temporada}/${etapa}`)
      }
    }
  }

  const escolherAno = (a: string) => {
    const ligas = ligasDoAno(a, indice)
    if (!ligas.length) return
    // mantém a mesma liga quando ela existe no novo ano (ex.: Liga BFA 2023 → 2022)
    const atual = ligasDoAno(ano, indice).find(ehAtiva)
    escolher(ligas.find((l) => l.nome === atual?.nome) ?? ligas[0])
  }

  return { ano, historico: hist, temporada: temp, divisao: div, tabelaUrl, ligas: ligasDoAno(ano, indice), indice, ehAtiva, escolher, escolherAno }
}
