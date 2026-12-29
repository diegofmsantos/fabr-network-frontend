/**
 * Edições históricas (2009–2024) e times de outras épocas — dados do banco
 * (tabelas HistoricoEdicao e TimeHistorico, carregadas do "Banco de Dados da Elite").
 */
import { useQuery } from '@tanstack/react-query'
import { api } from '@/libs/axios'
import { useTimes } from '@/hooks/useTimes'
import type { Divisao, EdicaoHistorica } from '@/stores/temporadaStore'

export interface CompeticaoIndice {
  competicao: string
  slug: string
  titulo: string
  numTimes: number
  campeao: string | null
  vice: string | null
}
export interface AnoIndice {
  ano: string
  competicoes: CompeticaoIndice[]
}

export interface JogoHist {
  data: string // AAAA-MM-DD
  casa: string
  placarCasa: number
  visitante: string
  placarVisitante: number
  wo: 0 | 1 | 2 // 0 = normal, 1 = W.O., 2 = W.O. (não realizado)
}
export interface EtapaHist {
  slug: string
  nome: string
  jogos: JogoHist[]
}
export interface GrupoHist {
  conferencia: string | null
  grupo: string | null
  times: { nome: string; v: number; d: number; pf: number; pc: number }[]
}
export interface TimeHist {
  sigla: string
  logo: string | null
  capacete: string | null
  canonico: string
  cor: string | null
}
export interface EdicaoBanco {
  ano: string
  competicao: string
  slug: string
  ordem: number
  titulo: string
  numTimes: number
  campeao: string | null
  vice: string | null
  etapas: EtapaHist[]
  classificacao: GrupoHist[]
}
export interface EdicaoHistoricaDados extends EdicaoBanco {
  times: Record<string, TimeHist>
}
export interface TimeHistoricoBanco {
  nome: string
  nomeAtual: string
  logo: string | null
  capacete: string | null
  cor: string | null
}

/** Opção de liga exibida no seletor (banco ou histórico). */
export type OpcaoLiga =
  | { tipo: 'db'; nome: string; divisao: Divisao; temporada: '2025' | '2026' }
  | { tipo: 'hist'; nome: string; ano: string; slug: string }

/** Anos do seletor, do mais recente ao mais antigo (2020 e 2021 não tiveram jogos). */
export const ANOS_SELETOR: string[] = Array.from({ length: 2026 - 2009 + 1 }, (_, i) => String(2026 - i)).filter((a) => a !== '2020' && a !== '2021')

const UM_DIA = 1000 * 60 * 60 * 24

/** Índice das edições históricas (ano → competições). */
export function useIndiceHistorico() {
  return useQuery<AnoIndice[]>({
    queryKey: ['historico', 'indice'],
    queryFn: async () => (await api.get('/historico')).data,
    staleTime: UM_DIA,
    gcTime: UM_DIA,
  })
}

/** Todas as edições completas (rankings de História, Rating, Títulos e Compare). */
export function useHistoricoCompleto(enabled = true) {
  return useQuery<EdicaoBanco[]>({
    queryKey: ['historico', 'completo'],
    queryFn: async () => (await api.get('/historico/completo')).data,
    staleTime: UM_DIA,
    gcTime: UM_DIA,
    enabled,
  })
}

/** Times de outras épocas, por nome da época. */
export function useTimesHistoricos() {
  return useQuery<Record<string, TimeHistoricoBanco>>({
    queryKey: ['historico', 'times'],
    queryFn: async () => {
      const lista: TimeHistoricoBanco[] = (await api.get('/historico/times')).data
      return Object.fromEntries(lista.map((t) => [t.nome, t]))
    },
    staleTime: UM_DIA,
    gcTime: UM_DIA,
  })
}

export function ligasDoAno(ano: string, indice: AnoIndice[] | undefined): OpcaoLiga[] {
  if (ano === '2026') return [
    { tipo: 'db', nome: 'Superliga D1', divisao: 'D1', temporada: '2026' },
    { tipo: 'db', nome: 'Superliga D2', divisao: 'D2', temporada: '2026' },
  ]
  if (ano === '2025') return [{ tipo: 'db', nome: 'Superliga D1', divisao: 'D1', temporada: '2025' }]
  const a = indice?.find((x) => x.ano === ano)
  return (a?.competicoes ?? []).map((c) => ({ tipo: 'hist', nome: c.competicao, ano, slug: c.slug }))
}

export function competicaoDoIndice(ed: EdicaoHistorica | null, indice: AnoIndice[] | undefined): CompeticaoIndice | null {
  if (!ed) return null
  return indice?.find((a) => a.ano === ed.ano)?.competicoes.find((c) => c.slug === ed.slug) ?? null
}

export function urlTabelaHistorica(ano: string, slug: string, etapa = 'temporada-regular') {
  return `/tabela/historico/${ano}/${slug}/${etapa}`
}

/** Palavras do nome sem acentos e sem FA/de/do/da/dos/das. */
const semAcento = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '')
export const palavras = (n: string) => semAcento(n).replace(/\b(FA|de|do|da|dos|das)\b/gi, ' ').trim().split(/\s+/)

/**
 * Siglas de 3 letras de uma edição: a oficial quando o time existe hoje;
 * senão gera uma, única dentro da edição (mesma regra do protótipo).
 */
export function siglasDaEdicao(nomes: string[], oficiais: Record<string, string>): Record<string, string> {
  const usado = new Set<string>(), mapa: Record<string, string> = {}
  nomes.filter((n) => oficiais[n]).forEach((n) => { mapa[n] = oficiais[n]; usado.add(mapa[n]) })
  nomes.filter((n) => !oficiais[n]).forEach((n) => {
    const w = palavras(n)
    const cand = [w[0].slice(0, 3), w.map((x) => x[0]).join('').slice(0, 3).padEnd(3, w[0][1] || 'X'), w[0].slice(0, 2) + (w[1] || w[0])[0]]
    let c = cand.map((x) => x.toUpperCase()).find((x) => x.length === 3 && !usado.has(x))
    let i = 2
    while (!c) { const t = (w[0].slice(0, 2) + i++).toUpperCase(); if (!usado.has(t)) c = t }
    mapa[n] = c
    usado.add(c)
  })
  return mapa
}

/** Nomes de todos os times de uma edição (classificação + jogos), na ordem em que aparecem. */
export function nomesDaEdicao(ed: Pick<EdicaoBanco, 'classificacao' | 'etapas'>): string[] {
  const s = new Set<string>()
  ed.classificacao.forEach((g) => g.times.forEach((t) => s.add(t.nome)))
  ed.etapas.forEach((e) => e.jogos.forEach((j) => { s.add(j.casa); s.add(j.visitante) }))
  return [...s]
}

/** Siglas oficiais (D1 2026) por nome. */
export function useSiglasOficiais() {
  const { data } = useTimes('2026', 'D1')
  return Object.fromEntries((data ?? []).map((t) => [t.nome as string, t.sigla as string])) as Record<string, string>
}

export function useEdicaoHistorica(ano?: string | null, slug?: string | null) {
  const ed = useQuery<EdicaoBanco>({
    queryKey: ['historico', ano, slug],
    queryFn: async () => (await api.get(`/historico/${ano}/${slug}`)).data,
    enabled: !!ano && !!slug,
    staleTime: UM_DIA,
    gcTime: UM_DIA,
  })
  const th = useTimesHistoricos()
  const oficiais = useSiglasOficiais()
  let data: EdicaoHistoricaDados | undefined
  if (ed.data && th.data) {
    const nomes = nomesDaEdicao(ed.data)
    const sig = siglasDaEdicao(nomes, oficiais)
    const times: Record<string, TimeHist> = {}
    nomes.forEach((n) => {
      const t = th.data[n]
      times[n] = { sigla: sig[n], logo: t?.logo ?? null, capacete: t?.capacete ?? null, canonico: t?.nomeAtual ?? n, cor: t?.cor ?? null }
    })
    data = { ...ed.data, times }
  }
  return { data, isLoading: ed.isLoading || th.isLoading, error: ed.error || th.error }
}

/** Formata AAAA-MM-DD como DD/MM/AAAA. */
export const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`

/** Cor da conferência (mesma regra do protótipo). */
export const corConferencia = (c: string | null | undefined) =>
  !c ? '#374151'
    : /Sudeste/.test(c) ? '#dc2626'
      : /Sul/.test(c) ? '#06b6d4'
        : /Nordeste/.test(c) ? '#f97316'
          : /Norte|Centro|Central/.test(c) ? '#16a34a'
            : /Leste/.test(c) ? '#9333ea'
              : /Oeste/.test(c) ? '#ca8a04'
                : '#374151'

/** Iniciais para times sem logo. */
export const iniciais = (n: string) => palavras(n).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
