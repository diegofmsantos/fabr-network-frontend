/**
 * Jogos de uma temporada do banco no formato usado pelas páginas do redesign
 * (equivalente ao agJogos() do protótipo): fase com nome de exibição, conferência,
 * "Semana N" da temporada regular, hora, W.O. etc.
 */
import { useQuery } from '@tanstack/react-query'
import { api } from '@/libs/axios'
import { urlTabelaHistorica, type EdicaoHistoricaDados } from '@/utils/historico'

export interface TimeJogo {
    id: number
    nome: string
    sigla: string
    cor: string
    logo: string // caminho público completo
}

export interface JogoTemporada {
    id: number
    data: Date          // data local (sem fuso), meia-noite
    iso: string         // AAAA-MM-DD
    hora: string        // 'HH:MM' ou ''
    casa: TimeJogo | null
    visitante: TimeJogo | null
    placarCasa: number | null
    placarVisitante: number | null
    finalizado: boolean
    status: string      // Finalizado · Agendado · Adiado
    wo: boolean
    local: string
    faseBanco: string
    fase: string        // Temporada Regular · Wild Card de Conferência · ... · Brasil Bowl 2026
    faseCurta: string   // Semana N · Wild Card · Semis de Conf. · Finais de Conf. · Semifinal Nacional · Brasil Bowl
    slugEtapa: string   // temporada-regular · wild-card · semifinal-conferencia · final-conferencia · semifinal-nacional · final-nacional
    conf: string        // 'Conferência Sudeste' (vazio nas fases nacionais)
    rod: string         // 'Semana N' (temporada regular)
    temporada: string
    divisao: string
    observacoes: string | null
    link?: string       // edições históricas: leva à tabela da etapa (não há página do jogo)
}

const NOME_CONF: Record<string, string> = {
    SUDESTE: 'Sudeste', SUL: 'Sul', NORDESTE: 'Nordeste', 'CENTRO NORTE': 'Centro-Norte', 'CENTRO-NORTE': 'Centro-Norte',
    NORTE: 'Norte', OESTE: 'Oeste', LESTE: 'Leste', 'CENTRO OESTE': 'Centro-Oeste',
}
export const nomeConferencia = (c?: string | null) => {
    if (!c || /nacional/i.test(c)) return ''
    const k = c.toUpperCase().replace(/_/g, ' ')
    return 'Conferência ' + (NOME_CONF[k] ?? (c.charAt(0).toUpperCase() + c.slice(1).toLowerCase()))
}

export function nomeFase(faseBanco: string, temporada: string): { fase: string; curta: string; slug: string } {
    const f = faseBanco.toUpperCase()
    if (f.includes('TEMPORADA')) return { fase: 'Temporada Regular', curta: '', slug: 'temporada-regular' }
    if (f.includes('WILD')) return { fase: 'Wild Card de Conferência', curta: 'Wild Card', slug: 'wild-card' }
    if (f.includes('SEMIFINAL') && f.includes('CONFER')) return { fase: 'Semifinais de Conferência', curta: 'Semis de Conf.', slug: 'semifinal-conferencia' }
    if (f.includes('FINAL') && f.includes('CONFER')) return { fase: 'Finais de Conferência', curta: 'Finais de Conf.', slug: 'final-conferencia' }
    if (f.includes('SEMIFINAL')) return { fase: 'Semifinal Nacional', curta: 'Semifinal Nacional', slug: 'semifinal-nacional' }
    if (f.includes('FINAL')) return { fase: `Brasil Bowl ${temporada}`, curta: 'Brasil Bowl', slug: 'final-nacional' }
    return { fase: faseBanco, curta: faseBanco, slug: faseBanco.toLowerCase() }
}

const STATUS: Record<string, string> = { FINALIZADO: 'Finalizado', AGENDADO: 'Agendado', ADIADO: 'Adiado', AO_VIVO: 'Ao vivo', 'AO VIVO': 'Ao vivo', CANCELADO: 'Cancelado' }

export const logoTime = (logo?: string | null) => (logo ? (logo.startsWith('/') || logo.startsWith('http') ? logo : `/assets/times/logos/${logo}`) : '')
export const capaceteTime = (c?: string | null) => (c ? (c.startsWith('/') || c.startsWith('http') ? c : `/assets/times/capacetes/${c}`) : '')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const time = (t: any): TimeJogo | null => (t ? { id: t.id, nome: t.nome, sigla: t.sigla, cor: t.cor, logo: logoTime(t.logo) } : null)

/** sábado do fim de semana (domingo pertence ao sábado anterior; sexta ao seguinte) */
export const sabado = (d: Date) => { const x = new Date(d); const w = x.getDay(); x.setDate(x.getDate() + (w === 0 ? -1 : 6 - w)); x.setHours(0, 0, 0, 0); return x.getTime() }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function montarJogos(lista: any[], temporada: string, divisao: string): JogoTemporada[] {
    const out: JogoTemporada[] = lista.map((j) => {
        // o banco guarda a hora de Brasília rotulada como UTC
        const iso = String(j.dataJogo).slice(0, 10)
        const hh = String(j.dataJogo).slice(11, 16)
        const [y, m, d] = iso.split('-').map(Number)
        const nf = nomeFase(j.fase, temporada)
        const st = STATUS[String(j.status).toUpperCase()] ?? j.status
        return {
            id: j.id,
            data: new Date(y, m - 1, d),
            iso,
            hora: hh && hh !== '00:00' ? hh : '',
            casa: time(j.timeCasa),
            visitante: time(j.timeVisitante),
            placarCasa: j.placarCasa,
            placarVisitante: j.placarVisitante,
            finalizado: st === 'Finalizado',
            status: st,
            wo: /\bW\.?O\.?\b/i.test(j.observacoes ?? ''),
            local: j.local && j.local !== 'A definir' ? j.local : '',
            faseBanco: j.fase,
            fase: nf.fase,
            faseCurta: nf.curta,
            slugEtapa: nf.slug,
            conf: nf.slug === 'semifinal-nacional' || nf.slug === 'final-nacional' ? '' : nomeConferencia(j.conferencia),
            rod: '',
            temporada,
            divisao,
            observacoes: j.observacoes ?? null,
        }
    })
    // "Semana N": semanas (sábado) com jogos da temporada regular, em ordem
    const sem = [...new Set(out.filter((j) => j.fase === 'Temporada Regular').map((j) => sabado(j.data)))].sort((a, b) => a - b)
    out.forEach((j) => {
        if (j.fase === 'Temporada Regular') { j.rod = 'Semana ' + (sem.indexOf(sabado(j.data)) + 1); j.faseCurta = j.rod }
    })
    return out.sort((a, b) => a.data.getTime() - b.data.getTime() || a.hora.localeCompare(b.hora))
}

/** Jogos de uma edição histórica (2009–2024) no formato da agenda */
export function jogosDaEdicao(ed: EdicaoHistoricaDados): JogoTemporada[] {
    // grupo/conferência de cada time (para o rótulo dos jogos da temporada regular)
    const grupo: Record<string, string> = {}
    ed.classificacao.forEach((g) => g.times.forEach((t) => { grupo[t.nome] = g.conferencia || g.grupo || '' }))
    const tm = (n: string): TimeJogo => { const t = ed.times[n]; return { id: 0, nome: n, sigla: t?.sigla ?? '', cor: t?.cor ?? '', logo: logoTime(t?.logo) } }
    let id = 0
    const out: JogoTemporada[] = ed.etapas.flatMap((e) => e.jogos.filter((j) => j.data).map((j) => {
        const [y, m, d] = j.data.split('-').map(Number)
        const regular = e.slug === 'temporada-regular'
        const g = regular && grupo[j.casa] && grupo[j.casa] === grupo[j.visitante] ? grupo[j.casa] : ''
        return {
            id: -(++id), data: new Date(y, m - 1, d), iso: j.data, hora: '',
            casa: tm(j.casa), visitante: tm(j.visitante), placarCasa: j.placarCasa, placarVisitante: j.placarVisitante,
            finalizado: true, status: 'Finalizado', wo: !!j.wo, local: '',
            faseBanco: e.nome, fase: regular ? 'Temporada Regular' : e.nome, faseCurta: e.nome, slugEtapa: e.slug,
            conf: g ? (/^(confer|grupo|divis)/i.test(g) ? g : 'Conferência ' + g) : '', rod: '',
            temporada: ed.ano, divisao: 'D1', observacoes: null, link: urlTabelaHistorica(ed.ano, ed.slug, e.slug),
        }
    }))
    const sem = [...new Set(out.filter((j) => j.fase === 'Temporada Regular').map((j) => sabado(j.data)))].sort((a, b) => a - b)
    out.forEach((j) => { if (j.fase === 'Temporada Regular') { j.rod = 'Semana ' + (sem.indexOf(sabado(j.data)) + 1); j.faseCurta = j.rod } })
    return out.sort((a, b) => a.data.getTime() - b.data.getTime())
}

export function useJogosTemporada(temporada: string | null | undefined, divisao = 'D1') {
    return useQuery<JogoTemporada[]>({
        queryKey: ['jogos-temporada', temporada, divisao],
        queryFn: async () => {
            const r = await api.get(`/superliga/${temporada}/jogos`, { params: { divisao } })
            const lista = Array.isArray(r.data) ? r.data : r.data.jogos
            return montarJogos(lista, String(temporada), divisao)
        },
        enabled: !!temporada && (temporada === '2025' || temporada === '2026'),
        staleTime: 1000 * 60 * 2,
    })
}

/** dd/mm */
export const ddmm = (d: Date) => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0')
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
/** 26 e 27/09 · 31/10 e 01/11 (sábado e domingo do fim de semana) */
export const faixaFimDeSemana = (k: number) => {
    const s = new Date(k), u = new Date(k); u.setDate(u.getDate() + 1)
    return s.getMonth() === u.getMonth() ? String(s.getDate()).padStart(2, '0') + ' e ' + ddmm(u) : ddmm(s) + ' e ' + ddmm(u)
}
/** placar vazio quando não há (SEM_PLACAR) */
export const semPlacar = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v))

/** Link da página do jogo no site */
export const urlJogo = (j: Pick<JogoTemporada, 'id' | 'temporada' | 'divisao'>, aba?: string) =>
    `/tabela/${j.divisao.toLowerCase()}/${j.temporada}/jogo/${j.id}${aba ? '/' + aba : ''}`

/** cor do texto (preto/branco) pela luminância, como jgFg do protótipo */
export function corTexto(c: string) {
    const rgb = corRGB(c)
    const l = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255
    return l > 0.62 ? '#000' : '#fff'
}
export function luminancia(c: string) {
    const rgb = corRGB(c)
    return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255
}
export function corRGB(c: string): [number, number, number] {
    const h = String(c).match(/#([0-9a-f]{6})/i)
    if (h) return [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16)) as [number, number, number]
    const h3 = String(c).match(/#([0-9a-f]{3})\b/i)
    if (h3) return [0, 1, 2].map((i) => parseInt(h3[1][i] + h3[1][i], 16)) as [number, number, number]
    const m = String(c).match(/\d+/g)
    return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : [40, 40, 40]
}

export interface VideoJogo { id: number; compacto: string | null; videoUrl: string | null; temEstatisticas: boolean }
/** compactos (id do YouTube) e vídeos dos jogos da temporada, por id do jogo */
export function useVideosTemporada(temporada: string | null | undefined, divisao = 'D1') {
    return useQuery<Record<number, VideoJogo>>({
        queryKey: ['videos-temporada', temporada, divisao],
        queryFn: async () => {
            const r = await api.get(`/videos/${temporada}`, { params: { divisao } })
            return Object.fromEntries((r.data as VideoJogo[]).map((v) => [v.id, v]))
        },
        enabled: !!temporada && (temporada === '2025' || temporada === '2026'),
        staleTime: 1000 * 60 * 5,
    })
}
/** id do YouTube a partir de uma URL (embed, watch, youtu.be) */
export const idYoutube = (u?: string | null) => (u ? (u.match(/(?:embed\/|v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1] ?? null) : null)

export const BTN_SAIBA = 'text-[13px] text-[#00C700] uppercase my-1 hover:underline font-semibold py-1 px-2'
