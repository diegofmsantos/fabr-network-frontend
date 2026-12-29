/**
 * Rankings de jogadores e times (protótipo: RK_J / RK_T / rkMontar).
 * Fonte: /box/:temporada — estatísticas somadas dos box scores (2026) ou dos jogadores (2025).
 */
import { useQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { useMemo } from 'react'
import { api } from '@/libs/axios'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useEdicaoHistorica } from '@/utils/historico'

export type Soma = { nome: string; time: string; s: Record<string, number>; l: Record<string, number> }
export type DadosBox = { fonte: 'box' | 'jogadores'; jogos: number; jogadores: Soma[]; times: Soma[] }

/** Temporada Regular x Temporada Inteira (padrão do protótipo: inteira) */
export const useModoRanking = create<{ modo: 'regular' | 'inteira'; setModo: (m: 'regular' | 'inteira') => void; cat: string; setCat: (c: string) => void }>((set) => ({
    modo: 'inteira',
    setModo: (modo) => set({ modo }),
    cat: 'PASSE', // categoria aberta na home dos rankings
    setCat: (cat) => set({ cat }),
}))

export function useBox(temporada: string, divisao: string, modo: 'regular' | 'inteira') {
    return useQuery<DadosBox>({
        queryKey: ['box', temporada, divisao, modo],
        queryFn: async () => (await api.get(`/box/${temporada}`, { params: { divisao, ...(modo === 'regular' ? { fase: 'regular' } : {}) } })).data,
        enabled: ['2024', '2025', '2026'].includes(temporada),
        staleTime: 1000 * 60 * 2,
    })
}

export const CATS = ['PASSE', 'CORRIDA', 'RECEPÇÃO', 'RETORNO', 'DEFESA', 'CHUTE', 'PUNT'] as const
export type Cat = (typeof CATS)[number]

/** blocos de cada categoria: [título, slug] (mesma ordem do protótipo) */
export const BLOCOS: Record<Cat, [string, string][]> = {
    PASSE: [['JARDAS', 'passe-jardas'], ['PASSES(%)', 'passe-passes'], ['TOUCHDOWNS', 'passe-touchdowns'], ['JARDAS(AVG)', 'passe-jardasavg'], ['PASSES COMP.', 'passe-passes-comp'], ['PASSES TENT.', 'passe-passes-tent'], ['INTERCEPTAÇÕES', 'passe-interceptacoes'], ['SACKS', 'passe-sacks'], ['FUMBLES', 'passe-fumbles']],
    CORRIDA: [['JARDAS', 'corrida-jardas'], ['CORRIDAS', 'corrida-corridas'], ['TOUCHDOWNS', 'corrida-touchdowns'], ['JARDAS(AVG)', 'corrida-jardasavg'], ['FUMBLES', 'corrida-fumbles']],
    'RECEPÇÃO': [['JARDAS', 'recepcao-jardas'], ['RECEPÇÕES', 'recepcao-recepcoes'], ['TOUCHDOWNS', 'recepcao-touchdowns'], ['JARDAS(AVG)', 'recepcao-jardasavg'], ['ALVOS', 'recepcao-alvos']],
    RETORNO: [['JARDAS(AVG)', 'retorno-jardasavg'], ['RETORNOS', 'retorno-retornos'], ['JARDAS', 'retorno-jardas'], ['TOUCHDOWNS', 'retorno-touchdowns']],
    DEFESA: [['INTERCEPTAÇÕES', 'defesa-interceptacoes'], ['SACKS', 'defesa-sacks'], ['FUMBLES FORÇ.', 'defesa-fumbles-forc'], ['TOUCHDOWNS', 'defesa-touchdowns'], ['PASSES DESV.', 'defesa-passes-desv'], ['TACKLES(LOSS)', 'defesa-tacklesloss'], ['TACKLES TOTAIS', 'defesa-tackles-totais']],
    CHUTE: [['FG(%)', 'chute-fg'], ['FG BOM', 'chute-fg-bom'], ['MAIS LONGO', 'chute-mais-longo'], ['FG TENTADOS', 'chute-fg-tentados'], ['XP(%)', 'chute-xp'], ['XP BOM', 'chute-xp-bom'], ['XP TENTADOS', 'chute-xp-tentados']],
    PUNT: [['JARDAS(AVG)', 'punt-jardasavg'], ['PUNTS', 'punt-punts'], ['JARDAS', 'punt-jardas']],
}

export const NOTA: Record<string, string> = {
    'passe-passes': 'Mínimo de 20 passes tentados',
    'passe-jardasavg': 'Mínimo de 20 passes tentados',
    'corrida-jardasavg': 'Mínimo de 10 corridas',
    'recepcao-jardasavg': 'Mínimo de 5 recepções',
    'retorno-jardasavg': 'Mínimo de 3 retornos',
    'chute-fg': 'Mínimo de 3 FG tentados',
    'chute-xp': 'Mínimo de 5 XP tentados',
    'punt-jardasavg': 'Mínimo de 5 punts',
}

const g = (o: Soma, c: string) => o.s[c] || 0
const dv = (a: number, b: number) => (b ? a / b : null)
type Def = [(o: Soma) => number | null, 'n' | '%' | 'a', ((o: Soma) => number)?]
const DEF: Record<string, Def> = {
    'passe-jardas': [(o) => g(o, 'Passe|JDS'), 'n'], 'passe-passes': [(o) => dv(g(o, 'Passe|COMP') * 100, g(o, 'Passe|ATT')), '%', (o) => g(o, 'Passe|ATT')],
    'passe-touchdowns': [(o) => g(o, 'Passe|TDS'), 'n'], 'passe-jardasavg': [(o) => dv(g(o, 'Passe|JDS'), g(o, 'Passe|ATT')), 'a', (o) => g(o, 'Passe|ATT')],
    'passe-passes-comp': [(o) => g(o, 'Passe|COMP'), 'n'], 'passe-passes-tent': [(o) => g(o, 'Passe|ATT'), 'n'],
    'passe-interceptacoes': [(o) => g(o, 'Passe|INT'), 'n'], 'passe-sacks': [(o) => g(o, 'Passe|SCK'), 'n'], 'passe-fumbles': [(o) => g(o, 'Passe|FUM'), 'n'],
    'corrida-jardas': [(o) => g(o, 'Corrida|JDS'), 'n'], 'corrida-corridas': [(o) => g(o, 'Corrida|CAR'), 'n'], 'corrida-touchdowns': [(o) => g(o, 'Corrida|TDS'), 'n'],
    'corrida-jardasavg': [(o) => dv(g(o, 'Corrida|JDS'), g(o, 'Corrida|CAR')), 'a', (o) => g(o, 'Corrida|CAR')], 'corrida-fumbles': [(o) => g(o, 'Corrida|FUM'), 'n'],
    'recepcao-jardas': [(o) => g(o, 'Recepção|JDS'), 'n'], 'recepcao-recepcoes': [(o) => g(o, 'Recepção|REC'), 'n'], 'recepcao-touchdowns': [(o) => g(o, 'Recepção|TDS'), 'n'],
    'recepcao-jardasavg': [(o) => dv(g(o, 'Recepção|JDS'), g(o, 'Recepção|REC')), 'a', (o) => g(o, 'Recepção|REC')], 'recepcao-alvos': [(o) => g(o, 'Recepção|TGT'), 'n'],
    'retorno-jardas': [(o) => g(o, 'Retorno|JDS'), 'n'], 'retorno-retornos': [(o) => g(o, 'Retorno|RET'), 'n'], 'retorno-touchdowns': [(o) => g(o, 'Retorno|TDS'), 'n'],
    'retorno-jardasavg': [(o) => dv(g(o, 'Retorno|JDS'), g(o, 'Retorno|RET')), 'a', (o) => g(o, 'Retorno|RET')],
    'defesa-tackles-totais': [(o) => g(o, 'Defesa|TCK'), 'n'], 'defesa-fumbles-forc': [(o) => g(o, 'Defesa|FUMF'), 'n'], 'defesa-tacklesloss': [(o) => g(o, 'Defesa|TFL'), 'n'],
    'defesa-sacks': [(o) => g(o, 'Defesa|SCK'), 'n'], 'defesa-interceptacoes': [(o) => g(o, 'Defesa|INT'), 'n'], 'defesa-passes-desv': [(o) => g(o, 'Defesa|PBU'), 'n'],
    'defesa-touchdowns': [(o) => g(o, 'Defesa|TD'), 'n'], 'defesa-safeties': [(o) => g(o, 'Defesa|SFT'), 'n'],
    'chute-fg': [(o) => dv(g(o, 'Chute|FG BOM') * 100, g(o, 'Chute|FG TEN')), '%', (o) => g(o, 'Chute|FG TEN')], 'chute-fg-bom': [(o) => g(o, 'Chute|FG BOM'), 'n'],
    'chute-mais-longo': [(o) => o.l['Chute'] || 0, 'n'], 'chute-fg-tentados': [(o) => g(o, 'Chute|FG TEN'), 'n'],
    'chute-xp': [(o) => dv(g(o, 'Chute|XP BOM') * 100, g(o, 'Chute|XP TEN')), '%', (o) => g(o, 'Chute|XP TEN')], 'chute-xp-bom': [(o) => g(o, 'Chute|XP BOM'), 'n'], 'chute-xp-tentados': [(o) => g(o, 'Chute|XP TEN'), 'n'],
    'punt-jardasavg': [(o) => dv(g(o, 'Punt|JDS'), g(o, 'Punt|PNT')), 'a', (o) => g(o, 'Punt|PNT')], 'punt-punts': [(o) => g(o, 'Punt|PNT'), 'n'], 'punt-jardas': [(o) => g(o, 'Punt|JDS'), 'n'],
}

/** 1446 → "1.446" · 71.3% → "71.3%" (formato do protótipo) */
const f = (v: string) => {
    const m = v.match(/^(-?)(\d+)(?:[,.](\d+))?(%?)$/)
    if (!m) return v
    return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (m[3] ? '.' + m[3] : '') + m[4]
}

export type LinhaRk = { nome: string; time: string; valor: string; pos: number }

/** lista completa de uma estatística (jogadores ou times), já ordenada e com posição (empates dividem a posição) */
export function listaRanking(dados: DadosBox | undefined, slug: string, jogadores: boolean): LinhaRk[] {
    const def = DEF[slug]
    if (!dados || !def) return []
    const M = jogadores ? dados.jogadores : dados.times
    const mn = jogadores && def[2] ? parseInt((NOTA[slug] || '').match(/\d+/)?.[0] ?? '0') || 0 : 0
    const L = M.map((o) => ({ o, v: def[0](o) }))
        .filter((x): x is { o: Soma; v: number } => x.v !== null && !isNaN(x.v) && (def[1] === '%' ? true : x.v > 0) && (!mn || def[2]!(x.o) >= mn))
    L.sort((a, b) => b.v - a.v || (a.o.nome || a.o.time).localeCompare(b.o.nome || b.o.time))
    const meio = L.some((x) => def[1] === 'n' && Math.abs(x.v - Math.round(x.v)) > 1e-9)
    const fmt = (v: number) => def[1] === '%' ? f(Math.round(v * 10) / 10 + '%') : def[1] === 'a' ? f(v.toFixed(1)) : f(meio ? v.toFixed(1) : String(Math.round(v)))
    let pos = 0, ant: number | null = null
    return L.map((x, i) => {
        if (x.v !== ant) { pos = i + 1; ant = x.v }
        return { nome: jogadores ? x.o.nome : x.o.time, time: x.o.time, valor: fmt(x.v), pos }
    })
}

export const catDoSlug = (slug: string): Cat | null => CATS.find((c) => BLOCOS[c].some((b) => b[1] === slug)) ?? null

/**
 * De onde vêm os dados de jogadores da liga ativa:
 * 2025/2026 do banco; no histórico, só 2024 (planilha consolidada, divisão D1), filtrado pelos times da edição.
 */
export function useFonteDados() {
    const { historico, temporada, divisao } = useLigaAtiva()
    const ano = historico ? (historico.ano === '2024' ? '2024' : '') : (temporada === '2025' || temporada === '2026' ? temporada : '')
    const div = historico ? 'D1' : divisao
    const ed = useEdicaoHistorica(historico && ano ? historico.ano : null, historico?.slug)
    const nomes = useMemo(() => (historico && ed.data ? new Set(Object.keys(ed.data.times)) : null), [historico, ed.data])
    return { ano, div, nomes, carregando: !!historico && !!ano && ed.isLoading }
}

/** Box da liga ativa, já filtrado pelos times da edição histórica. */
export function useBoxLiga(modo: 'regular' | 'inteira') {
    const f = useFonteDados()
    const q = useBox(f.ano, f.div, f.ano === '2026' ? modo : 'inteira')
    const data = useMemo(() => (q.data && f.nomes
        ? { ...q.data, jogadores: q.data.jogadores.filter((x) => f.nomes!.has(x.time)), times: q.data.times.filter((x) => f.nomes!.has(x.nome)) }
        : q.data), [q.data, f.nomes])
    return { ...f, data, isLoading: q.isLoading || f.carregando }
}
