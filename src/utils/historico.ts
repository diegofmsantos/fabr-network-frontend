/**
 * Edições históricas (2009–2024) — dados estáticos gerados a partir do "BANCO DE DADOS DA ELITE"
 * (via protótipo). Índice embutido no bundle; cada edição é um JSON em /public/data/historico/<ano>/<slug>.json
 */
import { useQuery } from '@tanstack/react-query'
import indice from '@/data/historico-indice.json'
import type { Divisao, EdicaoHistorica } from '@/stores/temporadaStore'

export interface CompeticaoIndice {
  nome: string
  slug: string
  titulo: string
  campeao: string | null
  vice: string | null
  campeaoLogo?: string | null
  viceLogo?: string | null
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
}
export interface EdicaoHistoricaDados {
  ano: string
  competicao: string
  slug: string
  titulo: string
  numTimes: number
  campeao: string | null
  vice: string | null
  etapas: EtapaHist[]
  classificacao: GrupoHist[]
  times: Record<string, TimeHist>
}

export const INDICE_HISTORICO = indice as AnoIndice[]

/** Opção de liga exibida no seletor (banco ou histórico). */
export type OpcaoLiga =
  | { tipo: 'db'; nome: string; divisao: Divisao; temporada: '2025' | '2026' }
  | { tipo: 'hist'; nome: string; ano: string; slug: string }

/** Anos do seletor, do mais recente ao mais antigo (2020 e 2021 não tiveram jogos). */
export const ANOS_SELETOR: string[] = ['2026', '2025', ...INDICE_HISTORICO.map((a) => a.ano)]

export function ligasDoAno(ano: string): OpcaoLiga[] {
  if (ano === '2026') return [
    { tipo: 'db', nome: 'Superliga D1', divisao: 'D1', temporada: '2026' },
    { tipo: 'db', nome: 'Superliga D2', divisao: 'D2', temporada: '2026' },
  ]
  if (ano === '2025') return [{ tipo: 'db', nome: 'Superliga D1', divisao: 'D1', temporada: '2025' }]
  const a = INDICE_HISTORICO.find((x) => x.ano === ano)
  return (a?.competicoes ?? []).map((c) => ({ tipo: 'hist', nome: c.nome, ano, slug: c.slug }))
}

export function competicaoDoIndice(ed: EdicaoHistorica | null): CompeticaoIndice | null {
  if (!ed) return null
  return INDICE_HISTORICO.find((a) => a.ano === ed.ano)?.competicoes.find((c) => c.slug === ed.slug) ?? null
}

export function urlTabelaHistorica(ano: string, slug: string, etapa = 'temporada-regular') {
  return `/tabela/historico/${ano}/${slug}/${etapa}`
}

export function useEdicaoHistorica(ano?: string | null, slug?: string | null) {
  return useQuery<EdicaoHistoricaDados>({
    queryKey: ['historico', ano, slug],
    queryFn: async () => {
      const r = await fetch(`/data/historico/${ano}/${slug}.json`)
      if (!r.ok) throw new Error('Edição não encontrada')
      return r.json()
    },
    enabled: !!ano && !!slug,
    staleTime: Infinity,
    gcTime: Infinity,
  })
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
export const iniciais = (n: string) =>
  n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(FA|de|do|da|dos|das)\b/gi, ' ').trim().split(/\s+/)
    .slice(0, 2).map((w) => w[0]).join('').toUpperCase()
