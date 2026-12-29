"use client"

/** Compare › Times (acumulado histórico) e Compare › Jogadores (rankings da temporada) — montarCompare / montarCompareJogadores do protótipo */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useTimes } from '@/hooks/useTimes'
import { Loading } from '@/components/ui/Loading'
import { logoTime } from '@/lib/jogosTemporada'
import { Camisa } from '@/components/r27/time/ListaJogadores'
import { BLOCOS, listaRanking, useBoxLiga, type Cat } from '@/components/r27/ranking/dados'
import { historiaDados, ratingDados, titulosDados, useBaseHistoria } from '@/components/r27/ranking/historia'
import type { Jogador, Time } from '@/types'

const num = (v: number) => v.toLocaleString('pt-BR')
const pct = (v: number) => (v * 100).toFixed(1) + '%'
const dBR = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4)
const FASE: Record<string, string> = { 'temporada-regular': 'temporada regular', 'wild-card': 'wild card', 'semifinais-de-conferencia': 'semifinal de conferência', 'finais-de-conferencia': 'final de conferência', 'semifinal-nacional': 'semifinal nacional', 'final': 'final' }
const nomeFase = (s: string) => FASE[s] ?? String(s).replace(/-/g, ' ')
const norm = (t: string) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type ItemBusca = { v: string; t: string; s?: string; img?: string }

/** campo de busca: digita o nome e escolhe na lista (cmpBusca) */
function Busca({ rotulo, itens, sel, onPick }: { rotulo: string; itens: ItemBusca[]; sel: string | undefined; onPick: (v: string) => void }) {
    const cur = itens.find((i) => i.v === sel)
    const [txt, setTxt] = useState(cur?.t ?? '')
    const [aberto, setAberto] = useState(false)
    const inp = useRef<HTMLInputElement>(null)
    useEffect(() => { if (!aberto) setTxt(cur?.t ?? '') }, [cur, aberto])
    const q = norm(txt.trim() === (cur?.t ?? '') ? '' : txt)
    const r = itens.filter((i) => !q || norm(i.t + ' ' + (i.s || '')).includes(q)).slice(0, 14)
    return (
        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <label className="max-sm:!text-[12px]" style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 5 }}>{rotulo}</label>
            <input ref={inp} type="text" autoComplete="off" value={txt} placeholder="Buscar…"
                onFocus={(e) => { e.target.select(); setAberto(true) }} onChange={(e) => { setTxt(e.target.value); setAberto(true) }} onBlur={() => setAberto(false)}
                className="max-sm:!text-[14px] max-sm:!px-2.5" style={{ width: '100%', padding: '13px 14px', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff', fontWeight: 600, fontSize: 15 }} />
            {aberto && (
                <div style={{ position: 'absolute', left: 0, right: 0, top: '100%', marginTop: 4, background: '#fff', border: '1px solid #d1d5db', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.15)', maxHeight: 300, overflow: 'auto', zIndex: 30 }}>
                    {r.length ? r.map((i) => (
                        <div key={i.v} onMouseDown={(e) => { e.preventDefault(); setAberto(false); inp.current?.blur(); onPick(i.v) }}
                            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid #f1f1f1' }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {i.img ? <img alt="" src={i.img} style={{ width: 24, height: 24, objectFit: 'contain', flex: 'none' }} /> : <span style={{ width: 24, flex: 'none' }} />}
                            <span><b style={{ fontSize: 14 }}>{i.t}</b><span style={{ display: 'block', fontSize: 12, color: '#6b7280' }}>{i.s || ''}</span></span>
                        </div>
                    )) : <div style={{ padding: 12, color: '#6b7280', fontSize: 14 }}>Nenhum resultado</div>}
                </div>
            )}
        </div>
    )
}

const Trocar = ({ onClick, style }: { onClick: () => void; style?: React.CSSProperties }) => (
    <button type="button" onClick={onClick} title="Trocar de lado" aria-label="Trocar de lado" style={{ flex: 'none', width: 44, height: 44, borderRadius: 999, background: '#000', color: '#fff', fontSize: 20, fontWeight: 800, ...style }}>⇄</button>
)
const Card = ({ tit, children }: { tit: string; children: React.ReactNode }) => (
    <section className="max-sm:!px-4" style={{ background: '#fff', borderRadius: 12, padding: '18px 22px', marginTop: 16 }}>
        <div style={{ display: 'inline-block', background: '#000', color: '#fff', borderRadius: 12, padding: 8, fontWeight: 700, textTransform: 'uppercase', fontSize: 14, marginBottom: 8 }}>{tit}</div>
        {children}
    </section>
)
const Barra = ({ pa, ca, cb, vence, h = 8 }: { pa: number; ca: string; cb: string; vence: number; h?: number }) => (
    <div style={{ display: 'flex', gap: 3, height: h, marginTop: 6 }}>
        <div style={{ width: `${pa}%`, background: ca, opacity: vence === 2 ? 0.35 : 1, borderRadius: '99px 0 0 99px' }} />
        <div style={{ flex: 1, background: cb, opacity: vence === 1 ? 0.35 : 1, borderRadius: '0 99px 99px 0' }} />
    </div>
)
function LinhaM({ lab, x, y, f, menor, ca, cb, sx, sy }: { lab: string; x: number | null; y: number | null; f: (v: number) => string; menor?: boolean; ca: string; cb: string; sx?: React.ReactNode; sy?: React.ReactNode }) {
    const vx = x ?? 0, vy = y ?? 0
    let vence = 0
    if (x != null && y != null) vence = x === y ? 0 : (x > y) !== !!menor ? 1 : 2
    else if (x != null) vence = 1
    else if (y != null) vence = 2
    const tot = Math.abs(vx) + Math.abs(vy), pa = tot ? (Math.abs(vx) / tot) * 100 : 50
    const est = (w: number, c: string): React.CSSProperties => ({ fontWeight: 800, fontSize: 22, fontStyle: 'italic', letterSpacing: '-.5px', color: vence === w ? c : '#6b7280' })
    return (
        <div style={{ padding: '12px 0', borderTop: '1px solid #e5e5e5' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'baseline', gap: 12 }}>
                <div className="max-sm:!text-[18px]" style={{ ...est(1, ca), textAlign: 'left' }}>{x == null ? '–' : f(x)}{sx}</div>
                <div className="max-sm:!text-[10px] max-sm:!tracking-normal" style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '.8px', textTransform: 'uppercase', color: '#6b7280', textAlign: 'center' }}>{lab}</div>
                <div className="max-sm:!text-[18px]" style={{ ...est(2, cb), textAlign: 'right' }}>{sy}{y == null ? '–' : f(y)}</div>
            </div>
            <Barra pa={pa} ca={ca} cb={cb} vence={vence} />
        </div>
    )
}

// ============================ TIMES ============================

export function CompareTimes() {
    const router = useRouter()
    const sp = useSearchParams()
    const { ano } = useLigaAtiva()
    const ate = Number(ano) || 2026
    const { base, carregando } = useBaseHistoria()
    useEffect(() => { document.title = 'FABR Network - Compare Times' }, [])
    const calc = useMemo(() => {
        if (!base) return null
        const H = historiaDados(base.eds, base.canon, ate)
        const RT = ratingDados(base.eds, base.canon, ate, H).slice().sort((a, b) => b.R - a.R)
        const TT = titulosDados(base.times26, base.eds, base.canon, ate)
        return { H, RT, TT, nomes: H.map((t) => t.nome).sort((a, b) => a.localeCompare(b, 'pt')) }
    }, [base, ate])
    let A = sp.get('a') ?? '', B = sp.get('b') ?? ''
    // evolução do rating ano a ano
    const evol = useMemo(() => {
        if (!base || !calc) return null
        const anos = [...new Set(base.eds.map((e) => e.ano))].filter((y) => y <= ate).sort((a, b) => a - b)
        return { anos, l: anos.map((y) => ratingDados(base.eds, base.canon, y)) }
    }, [base, calc, ate])
    if (carregando || !base || !calc || !evol) return <div className="pt-10 text-center"><Loading /></div>

    const { H, RT, TT, nomes } = calc
    if (!nomes.includes(A)) A = RT[0]?.nome
    if (!nomes.includes(B) || B === A) B = RT.find((x) => x.nome !== A)?.nome ?? ''
    const go = (x: string, y: string) => router.replace(`/compare/times?a=${encodeURIComponent(x)}&b=${encodeURIComponent(y)}`, { scroll: false })
    const T26 = (n: string) => base.times26.find((t) => t.nome === n)
    const cor = (n: string) => base.visual(n).cor || '#222'
    const src = (n: string) => base.visual(n).logo
    const dados = (n: string) => {
        const h = H.find((t) => t.nome === n)!
        const i = RT.findIndex((t) => t.nome === n), tt = TT.find((t) => t.nome === n) ?? { N: { n: 0 }, C: { n: 0 }, E: { n: 0 }, T: 0 }
        return { n, h, rt: i >= 0 ? RT[i] : null, pos: i + 1, tt }
    }
    const a = dados(A), b = dados(B), ca = cor(A), cb = cor(B)
    const M: [string, number, number, (v: number) => string, boolean?][] = [
        ['Rating', a.rt?.R ?? 0, b.rt?.R ?? 0, num],
        ['Títulos', a.tt.T, b.tt.T, num],
        ['Nacionais', a.tt.N.n, b.tt.N.n, num],
        ['Conferências', a.tt.C.n, b.tt.C.n, num],
        ['Estaduais', a.tt.E.n, b.tt.E.n, num],
        ['Participações', a.h.np, b.h.np, num],
        ['Playoffs', a.h.npo, b.h.npo, num],
        ['Jogos', a.h.J, b.h.J, num],
        ['Vitórias', a.h.V, b.h.V, num],
        ['Derrotas', a.h.D, b.h.D, num, true],
        ['Aproveitamento', a.h.ap, b.h.ap, pct],
        ['Pontos pró', a.h.PF, b.h.PF, num],
        ['Pontos contra', a.h.PA, b.h.PA, num, true],
        ['Saldo de pontos', a.h.saldo, b.h.saldo, (v) => (v > 0 ? '+' : '') + num(v)],
        ['Maior invencibilidade', a.h.seq, b.h.seq, (v) => v + (v === 1 ? ' vitória' : ' vitórias')],
    ]
    const duelos = a.h.jg.filter((g) => g.a === B || g.b === B)
    let vA = 0, vB = 0, em = 0
    duelos.forEach((g) => { const pA = g.a === A ? g.pa : g.pb, pB = g.a === A ? g.pb : g.pa; if (pA > pB) vA++; else if (pB > pA) vB++; else em++ })
    const ordem = duelos.slice().sort((x, y) => y.d.localeCompare(x.d))

    // gráfico de evolução
    const { anos, l } = evol
    const ev: Record<string, (number | null)[]> = { [A]: [], [B]: [] }, evp: Record<string, (number | null)[]> = { [A]: [], [B]: [] }
    l.forEach((lst) => [A, B].forEach((n) => { const t = lst.find((x) => x.nome === n); ev[n].push(t && t.J ? t.R : null); evp[n].push(t && t.J ? 1 + lst.filter((z) => z.J > 0 && z.R > t.R).length : null) }))
    const W = 760, Hh = 232, pl = 46, pr = 18, pt = 28, pb2 = 30
    const mx = Math.max(1, ...[...ev[A], ...ev[B]].filter((v): v is number => v != null))
    const X = (i: number) => pl + (anos.length < 2 ? 0 : (i * (W - pl - pr)) / (anos.length - 1)), Y = (v: number) => pt + (Hh - pt - pb2) * (1 - v / mx)
    const linhaG = (n: string, c: string) => {
        const o = n === A ? B : A
        const pts = ev[n].map((v, i) => (v == null ? null : [X(i), Y(v), i, v] as const)).filter((p): p is readonly [number, number, number, number] => !!p)
        if (!pts.length) return null
        return (
            <g>
                <polyline fill="none" stroke={c} strokeWidth="3" strokeLinejoin="round" points={pts.map((p) => p[0] + ',' + p[1]).join(' ')} />
                {pts.map((p) => {
                    const i = p[2], vo = ev[o][i], acima = vo == null || p[3] >= vo, pos = evp[n][i]
                    return <g key={i}><circle cx={p[0]} cy={p[1]} r="4" fill={c}><title>{n} • {anos[i]}: {pos}º ({num(p[3])} pts)</title></circle><text x={p[0]} y={p[1] + (acima ? -9 : 17)} textAnchor="middle" fontSize="10.5" fontWeight="800" fill={c}>{pos}º</text></g>
                })}
            </g>
        )
    }
    const itensT: ItemBusca[] = nomes.map((n) => ({ v: n, t: n, s: T26(n)?.sigla ?? '', img: src(n) }))
    const Painel = ({ d, c, lado }: { d: ReturnType<typeof dados>; c: string; lado: 'a' | 'b' }) => (
        <div className="max-sm:!min-h-[180px] max-sm:!p-3" style={{ flex: 1, minWidth: 0, background: c, color: '#fff', borderRadius: 12, padding: '18px 20px', display: 'flex', flexDirection: 'column', alignItems: lado === 'a' ? 'flex-start' : 'flex-end', textAlign: lado === 'a' ? 'left' : 'right', position: 'relative', overflow: 'hidden', minHeight: 210, justifyContent: 'flex-end' }}>
            <div className="max-sm:!p-1" style={{ position: 'absolute', top: 10, [lado === 'a' ? 'right' : 'left']: 10, background: '#fff', borderRadius: 12, padding: 6 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {src(d.n) && <img alt="" src={src(d.n)} className="max-sm:!w-[52px] max-sm:!h-[52px]" style={{ width: 96, height: 96, objectFit: 'contain' }} />}
            </div>
            <div className="max-sm:!text-[10px]" style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.8px', opacity: 0.85 }}>{T26(d.n)?.sigla ?? ''}{d.pos ? (T26(d.n)?.sigla ? ' • ' : '') + d.pos + 'º NO RATING' : ''}</div>
            <div className="max-sm:!text-[17px]" style={{ fontSize: 26, fontWeight: 800, fontStyle: 'italic', textTransform: 'uppercase', lineHeight: 1.05, letterSpacing: -1, margin: '4px 0' }}>{d.n}</div>
            <div className="max-sm:!text-[26px]" style={{ fontSize: 38, fontWeight: 800, fontStyle: 'italic', letterSpacing: -1, lineHeight: 1 }}>{d.rt ? num(d.rt.R) : '–'}</div>
        </div>
    )
    return (
        <div className="pt-1 pb-20 max-lg:px-3" style={{ maxWidth: 880, margin: "0 auto" }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 14 }}>
                <Busca rotulo="Primeiro Time" itens={itensT} sel={A} onPick={(v) => go(v, B)} />
                <Trocar onClick={() => go(B, A)} style={{ marginTop: 22 }} />
                <Busca rotulo="Segundo Time" itens={itensT} sel={B} onPick={(v) => go(A, v)} />
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}><Painel d={a} c={ca} lado="a" /><Painel d={b} c={cb} lado="b" /></div>
            <Card tit="Comparativo">
                <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 2 }}>Acumulado de 2009 a {ate}. A barra mostra a proporção entre os dois; o número em cor é o melhor de cada linha.</div>
                {M.map(([lab, x, y, f, menor]) => <LinhaM key={lab} lab={lab} x={x} y={y} f={f} menor={menor} ca={ca} cb={cb} />)}
            </Card>
            <Card tit="Confronto direto">
                {duelos.length ? <>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 28, alignItems: 'baseline', margin: '6px 0 10px' }}>
                        <span style={{ fontSize: 34, fontWeight: 800, fontStyle: 'italic', color: ca }}>{vA}</span>
                        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.8px', color: '#6b7280', textAlign: 'center' }}>{duelos.length} {duelos.length === 1 ? 'JOGO' : 'JOGOS'}{em ? ' • ' + em + (em === 1 ? ' EMPATE' : ' EMPATES') : ''}</span>
                        <span style={{ fontSize: 34, fontWeight: 800, fontStyle: 'italic', color: cb }}>{vB}</span>
                    </div>
                    {ordem.map((g, i) => {
                        const pAv = g.a === A ? g.pa : g.pb, pBv = g.a === A ? g.pb : g.pa, win = pAv > pBv ? A : pBv > pAv ? B : null
                        const bd = (n: string) => (n === win ? <b>{n}</b> : n)
                        return (
                            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'baseline', padding: '8px 0', borderTop: '1px solid #eee', fontSize: 14 }}>
                                <span style={{ flex: 1 }}>{bd(g.a)} {g.pa} x {g.pb} {bd(g.b)}{g.wo ? ' (W.O.)' : ''}<span style={{ display: 'block', fontSize: 12, color: '#6b7280' }}>{g.comp} {g.ano}{g.fase ? ' • ' + nomeFase(g.fase) : ''}</span></span>
                                <span style={{ color: '#6b7280', whiteSpace: 'nowrap' }}>{dBR(g.d)}</span>
                            </div>
                        )
                    })}
                </> : <p style={{ color: '#6b7280', padding: '10px 0' }}>Esses times ainda não se enfrentaram até {ate}.</p>}
            </Card>
            <Card tit="Evolução do rating">
                <svg viewBox={`0 0 ${W} ${Hh}`} style={{ width: '100%', height: 'auto' }}>
                    {[0, 0.25, 0.5, 0.75, 1].map((f) => <g key={f}><line x1={pl} x2={W - pr} y1={Y(mx * f)} y2={Y(mx * f)} stroke="#e5e5e5" /><text x={pl - 6} y={Y(mx * f) + 4} fontSize="11" fill="#9ca3af" textAnchor="end">{num(Math.round(mx * f))}</text></g>)}
                    {anos.map((y, i) => (anos.length <= 9 || i % 2 === 0 || i === anos.length - 1) ? <text key={y} x={X(i)} y={Hh - 8} fontSize="11" fill="#9ca3af" textAnchor="middle">{y}</text> : null)}
                    {linhaG(A, ca)}{linhaG(B, cb)}
                </svg>
                <div style={{ display: 'flex', gap: 18, fontSize: 13, fontWeight: 700, marginTop: 4, flexWrap: 'wrap' }}><span style={{ color: ca }}>● {A}</span><span style={{ color: cb }}>● {B}</span></div>
            </Card>
        </div>
    )
}

// ============================ JOGADORES ============================

const POS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB', 'K', 'P']
const CATS_POS: Record<string, Cat[]> = { QB: ['PASSE', 'CORRIDA'], RB: ['CORRIDA', 'RECEPÇÃO', 'RETORNO'], WR: ['RECEPÇÃO', 'CORRIDA', 'RETORNO'], TE: ['RECEPÇÃO', 'CORRIDA'], OL: [], DL: ['DEFESA'], LB: ['DEFESA'], DB: ['DEFESA', 'RETORNO'], K: ['CHUTE'], P: ['PUNT'] }
const BAIXO: Record<string, 1> = { 'passe-interceptacoes': 1, 'passe-sacks': 1, 'passe-fumbles': 1, 'corrida-fumbles': 1 }
const pv = (v: string) => { const s = String(v).replace('%', '').replace(',', '.'); return /^-?\d{1,3}(\.\d{3})+$/.test(s) ? parseFloat(s.replace(/\./g, '')) : parseFloat(s) }

export function CompareJogadores() {
    const router = useRouter()
    const sp = useSearchParams()
    const box = useBoxLiga('inteira')
    const ativo = !!box.ano, temporada = box.ano
    const tq0 = useTimes(box.ano || '2026', box.div)
    // no histórico (2024), só os times da edição escolhida
    const tq = { isLoading: tq0.isLoading, data: box.nomes ? tq0.data?.filter((t) => box.nomes!.has(t.nome)) : tq0.data }
    useEffect(() => { document.title = 'FABR Network - Compare Jogadores' }, [])
    const pos = POS.includes(sp.get('pos') ?? '') ? sp.get('pos')! : 'QB'
    const ST = useMemo(() => {
        const st: Record<string, Record<string, { v: number; txt: string; pos: number }>> = {}
        if (!box.data) return st
        Object.values(BLOCOS).flat().forEach(([, slug]) => listaRanking(box.data, slug, true).forEach((x) => { (st[x.nome + '|' + x.time] = st[x.nome + '|' + x.time] || {})[slug] = { v: pv(x.valor), txt: x.valor, pos: x.pos } }))
        return st
    }, [box.data])
    const times: Record<string, Time> = useMemo(() => Object.fromEntries((tq.data ?? []).map((t) => [t.nome, t])), [tq.data])

    if (!ativo) return <div style={{ maxWidth: 880, margin: '0 auto', padding: '40px 12px', textAlign: 'center', color: '#6b7280' }}>O comparativo de jogadores existe apenas para as temporadas 2024, 2025 e 2026.</div>
    if (tq.isLoading || box.isLoading) return <div className="pt-10 text-center"><Loading /></div>

    type P = { n: string; time: string; camisa?: string; st: Record<string, { v: number; txt: string; pos: number }> }
    const lista: P[] = [], vistos: Record<string, 1> = {}
    ;(tq.data ?? []).forEach((t) => ((t.jogadores ?? []) as unknown as Jogador[]).forEach((j) => {
        const ps = j.posicao
        if (!(ps === pos || (ps === 'K/P' && (pos === 'K' || pos === 'P'))) || vistos[j.nome]) return
        vistos[j.nome] = 1
        lista.push({ n: j.nome, time: t.nome, camisa: j.camisa, st: ST[j.nome + '|' + t.nome] || {} })
    }))
    const nStat = (p: P) => Object.keys(p.st).length
    const slug0 = BLOCOS[(CATS_POS[pos] || [])[0]]?.[0]?.[1]
    const melhor = (p: P) => (slug0 && p.st[slug0] ? p.st[slug0].pos : 999)
    const ordem = lista.slice().sort((x, y) => melhor(x) - melhor(y) || nStat(y) - nStat(x) || x.n.localeCompare(y.n, 'pt'))
    const Pm: Record<string, P> = Object.fromEntries(lista.map((p) => [p.n, p]))
    let A = sp.get('a') ?? '', B = sp.get('b') ?? ''
    if (!Pm[A]) A = ordem[0]?.n ?? ''
    if (!Pm[B] || B === A) B = ordem.find((p) => p.n !== A)?.n ?? ''
    const a = Pm[A], b = Pm[B]
    const go = (np: string, x?: string, y?: string) => router.replace(`/compare/jogadores?pos=${np}${x ? '&a=' + encodeURIComponent(x) : ''}${y ? '&b=' + encodeURIComponent(y) : ''}`, { scroll: false })
    const cor = (n: string) => times[n]?.cor || '#222'
    const logo = (n: string) => logoTime(times[n]?.logo)
    const cats = (CATS_POS[pos] || []).map((c) => ({ cat: c, it: BLOCOS[c].map(([lab, slug]) => ({ lab, slug })) }))
    const Ps = ({ s, d }: { s?: { pos: number }; d?: boolean }) => s ? <span style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', [d ? 'marginRight' : 'marginLeft']: 6, letterSpacing: 0, fontStyle: 'normal' }}>{s.pos}º</span> : null
    const Painel = ({ p, lado }: { p: P; lado: 'a' | 'b' }) => {
        const partes = p.n.split(' ')
        return (
            <div className="max-sm:!min-h-[170px] max-sm:!p-3" style={{ flex: 1, minWidth: 0, background: cor(p.time), color: '#fff', borderRadius: 12, padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: lado === 'a' ? 'flex-start' : 'flex-end', textAlign: lado === 'a' ? 'left' : 'right', position: 'relative', overflow: 'hidden', minHeight: 190 }}>
                <div style={{ position: 'absolute', top: 10, [lado === 'a' ? 'right' : 'left']: 14, filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.3))' }}><Camisa className="max-sm:!h-[80px]" style={{ height: 150, width: 'auto', display: 'block' }} time={p.time} arquivo={p.camisa} ano={temporada} /></div>
                <div className="max-sm:!text-[17px]" style={{ fontSize: 28, fontWeight: 800, fontStyle: 'italic', lineHeight: 1.05, letterSpacing: -1, position: 'relative' }}>{partes[0]}<br /><span style={{ textTransform: 'uppercase' }}>{partes.slice(1).join(' ')}</span></div>
                <div className="max-sm:!text-[11px]" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 14, fontWeight: 600}}>
                    <span style={{ width: 34, height: 34, background: '#fff', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {logo(p.time) && <img alt="" src={logo(p.time)} style={{ width: 24, height: 24, objectFit: 'contain' }} />}
                    </span><span>{p.time}</span>
                </div>
            </div>
        )
    }
    let corpo: React.ReactNode
    if (!a || !b) corpo = <p style={{ textAlign: 'center', padding: '40px 0' }}>Selecione dois jogadores para compará-los</p>
    else {
        const ca = cor(a.time), cb = cor(b.time)
        const slugs: string[] = []
        cats.forEach((k) => k.it.forEach((i) => { if (a.st[i.slug] || b.st[i.slug]) slugs.push(i.slug) }))
        let sa = 0
        slugs.forEach((sl) => {
            const x = a.st[sl], y = b.st[sl]
            if (x && !y) { sa += 1; return } if (y && !x) return
            let vx = x.v, vy = y.v
            if (BAIXO[sl]) { vx = 1 / (vx + 1); vy = 1 / (vy + 1) }
            sa += vx + vy > 0 ? vx / (vx + vy) : 0.5
        })
        const oa = slugs.length ? Math.round((sa / slugs.length) * 100) : 50, ob = 100 - oa, vo = oa === ob ? 0 : oa > ob ? 1 : 2
        const blocos = cats.map((k) => {
            const ls = k.it.filter((i) => a.st[i.slug] || b.st[i.slug])
            return ls.length ? <Card key={k.cat} tit={k.cat}>{ls.map((i) => {
                const x = a.st[i.slug], y = b.st[i.slug]
                return <LinhaM key={i.slug} lab={i.lab} x={x ? x.v : null} y={y ? y.v : null} f={(v) => (v === x?.v ? x.txt : y?.txt ?? String(v))} menor={!!BAIXO[i.slug]} ca={ca} cb={cb} sx={<Ps s={x} />} sy={<Ps s={y} d />} />
            })}</Card> : null
        }).filter(Boolean)
        corpo = <>
            <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}><Painel p={a} lado="a" /><Painel p={b} lado="b" /></div>
            {slugs.length > 0 && <Card tit="Overall">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 12, padding: '6px 0 2px' }}>
                    <div className="max-sm:!text-[34px]" style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 44, letterSpacing: '-1.5px', lineHeight: 1, color: vo === 2 ? '#6b7280' : ca }}>{oa}<span style={{ fontSize: 22 }}>%</span></div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '.8px', textTransform: 'uppercase', color: '#6b7280', textAlign: 'center' }}>{vo ? <>Melhor no comparativo:<br /><span style={{ color: '#000', fontSize: 13 }}>{vo === 1 ? a.n : b.n}</span></> : 'Empate'}</div>
                    <div className="max-sm:!text-[34px]" style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 44, letterSpacing: '-1.5px', lineHeight: 1, textAlign: 'right', color: vo === 1 ? '#6b7280' : cb }}>{ob}<span style={{ fontSize: 22 }}>%</span></div>
                </div>
                <Barra pa={oa} ca={ca} cb={cb} vence={vo} h={10} />
                <p style={{ fontSize: 12, color: '#6b7280', marginTop: 10 }}>Média da disputa direta nas {slugs.length} {slugs.length === 1 ? 'estatística' : 'estatísticas'} abaixo. Nas negativas, menos é melhor.</p>
            </Card>}
            {blocos.length ? blocos : <Card tit="Estatísticas"><p style={{ color: '#6b7280', padding: '10px 0' }}>Sem estatísticas dos dois jogadores nesta posição nos rankings.</p></Card>}
            <p style={{ fontSize: 12, color: '#6b7280', marginTop: 12, textAlign: 'center' }}>Números {box.nomes ? `de ${temporada}` : `da Superliga ${box.div} ${temporada}`}, a partir dos rankings de jogadores. &quot;–&quot; indica que o atleta não aparece naquele ranking; o número pequeno é a posição no ranking. Nas estatísticas negativas (interceptações, sacks e fumbles), menos é melhor.</p>
        </>
    }
    const itens: ItemBusca[] = ordem.map((p) => ({ v: p.n, t: p.n, s: p.time, img: logo(p.time) }))
    return (
        <div className="pt-1 pb-20 max-lg:px-3" style={{ maxWidth: 880, margin: "0 auto" }}>
            <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 8 }}>Selecione a Posição</div>
            <div className="grid grid-cols-10 max-sm:grid-cols-5" style={{ gap: 8 }}>
                {POS.map((p) => <button key={p} type="button" onClick={() => go(p)} style={{ padding: '12px 0', borderRadius: 8, fontWeight: 800, fontSize: 16, background: '#000', color: p === pos ? '#63E300' : '#fff' }}>{p}</button>)}
            </div>
            <div style={{ fontSize: 13, margin: '8px 0 14px' }}>Jogadores: {lista.length}</div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
                <Busca rotulo="Primeiro Jogador" itens={itens} sel={A} onPick={(v) => go(pos, v, B)} />
                <Trocar onClick={() => go(pos, B, A)} style={{ marginBottom: 2 }} />
                <Busca rotulo="Segundo Jogador" itens={itens} sel={B} onPick={(v) => go(pos, A, v)} />
            </div>
            {corpo}
        </div>
    )
}
