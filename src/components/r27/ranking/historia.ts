/**
 * Ranking › História, Rating e Títulos (protótipo: rkHistoriaDados, rkRatingDados, rkTitulosDados).
 * Edições 2009–2024 vêm de /historico/completo; 2025 e 2026 (Superliga D1) dos jogos do banco.
 */
import { useMemo } from 'react'
import { useHistoricoCompleto, useTimesHistoricos, urlTabelaHistorica, type EdicaoBanco } from '@/utils/historico'
import { useJogosTemporada, urlJogo, logoTime, type JogoTemporada } from '@/lib/jogosTemporada'
import { useTimes } from '@/hooks/useTimes'
import type { Time } from '@/types'

export const RT_PTS = { camp: 1000, vice: 500, semi: 300, fconf: 200, sconf: 100, wc: 50, part: 100, vit: 80, prelim: 25 }

type JogoEd = { data: string; casa: string; pc: number | null; vis: string; pv: number | null; wo: 0 | 1 | 2; href: string }
type EtapaEd = { slug: string; jogos: JogoEd[] }
export type Edicao = { ano: number; comp: string; etapas: EtapaEd[]; campeao: string | null; vice: string | null }

export type Evento = { y: string; h?: string }
export type TimeHistoria = {
    nome: string; anos: Set<number>; po: Set<number>; pc: Map<string, { ano: number; comp: string; po: boolean }>
    jg: { d: string; ano: number; comp: string; fase: string; a: string; pa: number; b: string; pb: number; wo: boolean }[]
    J: number; V: number; D: number; E: number; PF: number; PA: number; jp: number[]; ja: number[]
    seq: number; sa: number; sb: number; seqJ: TimeHistoria['jg']; seqF: TimeHistoria['jg'][number] | null
    ap: number; saldo: number; np: number; npo: number; a0: number; a1: number
}
export type TimeRating = {
    nome: string; np: number; V: number; E: number; J: number; ed: number; camp: number; vice: number
    ex: number[]; ev: { camp: Evento[]; vice: Evento[]; ex: Evento[][] }; R26: number; R: number
}
export type TimeTitulos = { nome: string; N: { n: number; a: string }; C: { n: number; a: string }; E: { n: number; a: string }; T: number }

const SLUG_DB: Record<string, string> = {
    'temporada-regular': 'temporada-regular', 'wild-card': 'wild-card', 'semifinal-conferencia': 'semifinais-de-conferencia',
    'final-conferencia': 'finais-de-conferencia', 'semifinal-nacional': 'semifinal-nacional', 'final-nacional': 'final',
}
/** nível da etapa no mata-mata (0 = fase de grupos … 5 = final) */
export const nivel = (s: string) => /^temporada/.test(s) ? 0 : /^wild-card/.test(s) ? 1 : (/^oitavas/.test(s) || /^semifinais-de-conferencia/.test(s)) ? 2
    : (/^quartas/.test(s) || /^finais-de-conferencia/.test(s)) ? 3 : /^semifinal/.test(s) ? 4 : /^final/.test(s) ? 5 : 0

function edicaoDoBanco(ano: number, jogos: JogoTemporada[]): Edicao | null {
    if (!jogos.length) return null
    const m = new Map<string, JogoEd[]>()
    jogos.forEach((j) => {
        if (!j.casa || !j.visitante) return
        const s = SLUG_DB[j.slugEtapa] ?? j.slugEtapa
        if (!m.has(s)) m.set(s, [])
        const fin = j.finalizado && j.placarCasa !== null && j.placarVisitante !== null
        m.get(s)!.push({ data: j.iso, casa: j.casa.nome, pc: fin ? j.placarCasa : null, vis: j.visitante.nome, pv: fin ? j.placarVisitante : null, wo: j.wo ? 1 : 0, href: urlJogo(j) })
    })
    const ordem = ['temporada-regular', 'wild-card', 'semifinais-de-conferencia', 'finais-de-conferencia', 'semifinal-nacional', 'final']
    const etapas = ordem.filter((s) => m.has(s)).map((slug) => ({ slug, jogos: m.get(slug)! }))
    const fin = m.get('final')?.find((g) => g.pc !== null && g.pv !== null && g.pc !== g.pv)
    return { ano, comp: 'Superliga D1', etapas, campeao: fin ? (fin.pc! > fin.pv! ? fin.casa : fin.vis) : null, vice: fin ? (fin.pc! > fin.pv! ? fin.vis : fin.casa) : null }
}

function edicaoHistorica(e: EdicaoBanco): Edicao {
    return {
        ano: Number(e.ano), comp: e.competicao, campeao: e.campeao, vice: e.vice,
        etapas: e.etapas.map((st) => ({
            slug: st.slug,
            jogos: st.jogos.map((g) => ({ data: g.data, casa: g.casa, pc: g.placarCasa, vis: g.visitante, pv: g.placarVisitante, wo: g.wo, href: urlTabelaHistorica(e.ano, e.slug, st.slug) })),
        })),
    }
}

/** Todas as edições, os nomes de hoje (canon) e logo/cor de cada time — base dos rankings de História, Rating e Títulos */
export function useBaseHistoria() {
    const hc = useHistoricoCompleto()
    const th = useTimesHistoricos()
    const j25 = useJogosTemporada('2025', 'D1')
    const j26 = useJogosTemporada('2026', 'D1')
    const t26 = useTimes('2026', 'D1')
    const t25 = useTimes('2025', 'D1')
    const carregando = hc.isLoading || th.isLoading || j25.isLoading || j26.isLoading || t26.isLoading || t25.isLoading
    const base = useMemo(() => {
        if (carregando || !hc.data || !th.data) return null
        const eds: Edicao[] = hc.data.map(edicaoHistorica)
        const e25 = edicaoDoBanco(2025, j25.data ?? []), e26 = edicaoDoBanco(2026, j26.data ?? [])
        if (e25) eds.push(e25)
        if (e26) eds.push(e26)
        const thd = th.data
        const canon = (n: string) => thd[n]?.nomeAtual ?? n
        const atuais: Record<string, Time> = {}
        ;[...(t25.data ?? []), ...(t26.data ?? [])].forEach((t) => { atuais[t.nome] = t })
        const visual = (n: string) => {
            const t = atuais[n], h = thd[n]
            return { logo: t?.logo ? logoTime(t.logo) : h?.logo ?? '', cor: t?.cor || h?.cor || '#222' }
        }
        return { eds, canon, visual, times26: t26.data ?? [] }
    }, [carregando, hc.data, th.data, j25.data, j26.data, t25.data, t26.data])
    return { base, carregando }
}

export function historiaDados(eds: Edicao[], canon: (n: string) => string, ate: number): TimeHistoria[] {
    const T: Record<string, TimeHistoria> = {}
    const gets = (n: string) => T[n] || (T[n] = { nome: n, anos: new Set(), po: new Set(), pc: new Map(), jg: [], J: 0, V: 0, D: 0, E: 0, PF: 0, PA: 0, jp: [], ja: [], seq: 0, sa: 0, sb: 0, seqJ: [], seqF: null, ap: 0, saldo: 0, np: 0, npo: 0, a0: 0, a1: 0 })
    const L: { d: string; ano: number; comp: string; fase: string; a: string; pa: number; b: string; pb: number; wo: boolean }[] = []
    eds.filter((e) => e.ano <= ate).forEach((e) => e.etapas.forEach((st) => st.jogos.forEach((g) => {
        if (g.pc === null || g.pv === null || g.wo === 2) return
        L.push({ d: g.data, ano: e.ano, comp: e.comp, fase: st.slug, a: canon(g.casa), pa: g.pc, b: canon(g.vis), pb: g.pv, wo: g.wo === 1 })
    })))
    L.sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0))
    L.forEach((g) => {
        ;([[g.a, g.pa, g.pb], [g.b, g.pb, g.pa]] as [string, number, number][]).forEach(([n, p, o]) => {
            const t = gets(n)
            t.anos.add(g.ano); if (g.fase !== 'temporada-regular') t.po.add(g.ano); t.J++; t.ja.push(g.ano)
            const k = g.ano + '|' + g.comp, e = t.pc.get(k) || { ano: g.ano, comp: g.comp, po: false }
            t.pc.set(k, e); if (g.fase !== 'temporada-regular') e.po = true
            t.jg.push(g)
            if (p > o) { t.V++; t.jp.push(1) } else if (p < o) { t.D++; t.jp.push(0) } else { t.E++; t.jp.push(0) }
            if (!g.wo) { t.PF += p; t.PA += o }
        })
    })
    Object.values(T).forEach((t) => {
        let m = 0, c = 0, fim = -1
        t.jp.forEach((w, i) => { c = w ? c + 1 : 0; if (c > m) { m = c; fim = i } })
        t.seq = m; t.sa = m ? t.ja[fim - m + 1] : 0; t.sb = m ? t.ja[fim] : 0
        t.seqJ = m ? t.jg.slice(fim - m + 1, fim + 1) : []; t.seqF = m ? t.jg[fim + 1] || null : null
        t.ap = t.J ? (t.V + t.E / 2) / t.J : 0; t.saldo = t.PF - t.PA; t.np = t.anos.size; t.npo = t.po.size
        t.a0 = Math.min(...t.anos); t.a1 = Math.max(...t.anos)
    })
    return Object.values(T)
}

export function ratingDados(eds: Edicao[], canon: (n: string) => string, ate: number, hist?: TimeHistoria[]): TimeRating[] {
    const base = hist ?? historiaDados(eds, canon, ate)
    const T: Record<string, TimeRating> = {}
    base.forEach((t) => { T[t.nome] = { nome: t.nome, np: t.np, V: t.V, E: t.E, J: t.J, ed: 0, camp: 0, vice: 0, ex: [0, 0, 0, 0, 0], ev: { camp: [], vice: [], ex: [[], [], [], [], []] }, R26: 0, R: t.V * RT_PTS.vit } })
    const EX = [RT_PTS.prelim, RT_PTS.wc, RT_PTS.sconf, RT_PTS.fconf, RT_PTS.semi]
    eds.filter((e) => e.ano <= ate).forEach((e) => {
        const ult: Record<string, number> = {}, ref: Record<string, string> = {}, refLv: Record<string, number> = {}
        e.etapas.forEach((st) => {
            const lv = nivel(st.slug)
            st.jogos.forEach((g) => [canon(g.casa), canon(g.vis)].forEach((n) => {
                if (ult[n] == null || lv > ult[n]) ult[n] = lv
                if (refLv[n] == null || lv >= refLv[n]) { refLv[n] = lv; ref[n] = g.href }
            }))
        })
        const champ = e.campeao ? canon(e.campeao) : '', vice = e.vice ? canon(e.vice) : ''
        const atual = e.ano === ate, rot = String(e.ano)
        Object.keys(ult).forEach((n) => {
            const t = T[n]; if (!t) return
            const r0 = t.R; t.ed++; t.R += RT_PTS.part
            if (ult[n] === 5) {
                if (n === champ) { t.R += RT_PTS.camp; t.camp++; t.ev.camp.push({ y: rot, h: ref[n] }) }
                else if (n === vice || !champ) { t.R += RT_PTS.vice; t.vice++; t.ev.vice.push({ y: rot, h: ref[n] }) }
                else { t.R += EX[4]; t.ex[4]++; t.ev.ex[4].push({ y: rot, h: ref[n] }) }
            } else { t.R += EX[ult[n]]; t.ex[ult[n]]++; t.ev.ex[ult[n]].push({ y: rot, h: ref[n] }) }
            if (atual) t.R26 += t.R - r0
        })
        if (atual) e.etapas.forEach((st) => st.jogos.forEach((g) => {
            if (g.pc === null || g.pv === null || g.wo === 2 || g.pc === g.pv) return
            const w = canon(g.pc > g.pv ? g.casa : g.vis); if (T[w]) T[w].R26 += RT_PTS.vit
        }))
    })
    return Object.values(T)
}

/** posição do time no Rating ao final de cada edição (gráfico do detalhamento) */
export function posicoesRating(eds: Edicao[], canon: (n: string) => string, ate: number) {
    const anos = [...new Set(eds.map((e) => e.ano))].filter((y) => y <= ate).sort((a, b) => a - b)
    const M: Record<number, Record<string, number>> = {}
    anos.forEach((y) => {
        const l = ratingDados(eds, canon, y).filter((x) => x.J > 0)
        M[y] = {}
        l.forEach((x) => { M[y][x.nome] = 1 + l.filter((z) => z.R > x.R).length })
    })
    return (nome: string) => anos.filter((y) => M[y]?.[nome] != null).map((y) => [y, M[y][nome]] as [number, number])
}

const anosDe = (txt: string) => (String(txt).match(/\d{2,4}/g) || []).map((y) => (y.length === 2 ? '20' + y : y))
const juntar = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a.join(''))

export function titulosDados(times: Time[], eds: Edicao[], canon: (n: string) => string, ate: number): TimeTitulos[] {
    const L: TimeTitulos[] = []
    const nomes = new Set<string>()
    times.forEach((t) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const x = t as any
        const tit = (Array.isArray(x.titulos) ? x.titulos[0] : x.titulos) ?? {}
        const ateAno = (txt: string) => { const a = anosDe(String(txt ?? '').replace(/^\d+\s*/, '')).filter((y) => +y <= ate); return { n: a.length, a: juntar(a) } }
        const N = ateAno(tit.nacionais), C = ateAno(tit.conferencias), E = ateAno(tit.estaduais)
        nomes.add(t.nome)
        L.push({ nome: t.nome, N, C, E, T: N.n + C.n + E.n })
    })
    // times sem página (extintos ou fora da Superliga): títulos nacionais pelos campeões do histórico
    const extra: Record<string, string[]> = {}
    eds.filter((e) => e.ano <= ate && e.campeao).forEach((e) => { const n = canon(e.campeao!); if (!nomes.has(n)) (extra[n] = extra[n] || []).push(String(e.ano)) })
    Object.keys(extra).forEach((n) => { const a = extra[n].sort(); L.push({ nome: n, N: { n: a.length, a: juntar(a) }, C: { n: 0, a: '' }, E: { n: 0, a: '' }, T: a.length }) })
    return L
}

/** edição anterior à temporada selecionada (para as setas ▲▼ do Rating) */
export const anoAnterior = (eds: Edicao[], ate: number) => {
    const anos = [...new Set(eds.map((e) => e.ano))].filter((y) => y < ate).sort((a, b) => b - a)
    return anos[0] ?? null
}
