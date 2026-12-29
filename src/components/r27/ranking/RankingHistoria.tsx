"use client"

/** Ranking › Títulos e Ranking › História (com Rating, detalhamento e gráfico de posição) */
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { corTexto } from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'
import {
    RT_PTS, anoAnterior, historiaDados, posicoesRating, ratingDados, titulosDados, useBaseHistoria,
    type Evento, type TimeHistoria, type TimeRating, type TimeTitulos,
} from './historia'

const f = (v: number) => Number(v).toLocaleString('pt-BR')
const pl = (n: number, s: string, p: string) => `${f(n)} ${n <= 1 ? s : p}`

type Visual = (n: string) => { logo: string; cor: string }
type Cat<X> = {
    titulo: string; slug: string; um: string; plu: string
    val: (x: X) => number; fmt: (x: X) => string; sub?: (x: X) => string; nota?: string
    det?: (x: X) => React.ReactNode; heroExtra?: (x: X) => React.ReactNode; mov?: (x: X, pos: number) => number | 'novo' | null
    subSempre?: boolean
}

const Seta = ({ aberto, cor, onClick }: { aberto: boolean; cor: string; onClick: () => void }) => (
    <button type="button" onClick={(e) => { e.stopPropagation(); onClick() }} aria-expanded={aberto} aria-label="Ver detalhamento"
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 999, marginLeft: 6, flex: 'none', color: cor, background: cor === '#fff' ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.08)' }}>
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'transform .2s', transform: aberto ? 'rotate(180deg)' : undefined }}><path d="m6 9 6 6 6-6" /></svg>
    </button>
)

const MovPill = ({ d, hero, ref0 }: { d: number | 'novo' | null; hero?: boolean; ref0: number | null }) => {
    if (d == null) return null
    const txt = d === 'novo' ? 'NOVO' : d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + -d : '–'
    const cor = d === 'novo' ? '#2563eb' : d > 0 ? '#15803d' : d < 0 ? '#dc2626' : '#6b7280'
    return <span title={`Posições em relação ao ranking de ${ref0}`} style={{ display: 'inline-block', fontSize: 10, fontWeight: 800, lineHeight: 1, padding: '3px 5px', borderRadius: 999, color: cor, background: hero ? '#fff' : '#f3f4f6', whiteSpace: 'nowrap' }}>{txt}</span>
}

const NomeHero = ({ nome }: { nome: string }) => {
    const w = nome.split(' ')
    return w.length === 3
        ? <h4 className="text-2xl font-extrabold italic uppercase leading-6 max-sm:text-xl" style={{ whiteSpace: 'nowrap' }}>{w.slice(0, 2).join(' ')}<br />{w[2]}</h4>
        : <h4 className="text-2xl font-extrabold italic uppercase leading-6 max-w-[170px] max-sm:text-xl">{nome}</h4>
}

function Bloco<X extends { nome: string }>({ c, dados, visual, full, base, refAno }: { c: Cat<X>; dados: X[]; visual: Visual; full?: boolean; base: string; refAno: number | null }) {
    const [abertos, setAbertos] = useState<Record<number, boolean>>({})
    const lst = dados.filter((x) => c.val(x) > 0 || (c.slug === 'saldo' && (x as unknown as TimeHistoria).J >= 1 && c.val(x) !== 0))
        .sort((a, b) => c.val(b) - c.val(a) || a.nome.localeCompare(b.nome, 'pt'))
    if (!lst.length) return null
    let pos = 0
    const ps = lst.map((x, i) => { if (i === 0 || c.val(x) !== c.val(lst[i - 1])) pos = i + 1; return pos })
    const vis = full ? lst : lst.slice(0, 5)
    const h = lst[0], V = visual(h.nome), lab = c.val(h) <= 1 ? c.um : c.plu
    const toggle = (i: number) => setAbertos((a) => ({ ...a, [i]: !a[i] }))
    const Det = ({ x, i }: { x: X; i: number }) => abertos[i] && c.det
        ? <li style={{ background: '#fff', borderRadius: 6, padding: '10px 16px', borderBottom: '1px solid #D9D9D9', color: '#000', listStyle: 'none' }}>{c.det(x)}</li> : null

    const hero = (
        <li className="flex items-center justify-between p-2 px-4 rounded-md shadow-lg text-white" style={{ backgroundColor: V.cor, minHeight: 240 }}>
            <div className="flex flex-col justify-center min-w-0" style={{ gap: 4 }}>
                <p className="text-[25px] font-bold" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{ps[0]}{c.mov && <MovPill d={c.mov(h, ps[0])} hero ref0={refAno} />}</p>
                <NomeHero nome={h.nome} />
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span className="max-sm:!text-[32px]" style={{ fontSize: 40, fontWeight: 800, fontStyle: 'italic', lineHeight: 1.1 }}>{c.fmt(h)}</span>
                    {full && <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', opacity: 0.85 }}>{lab}</span>}
                    {c.det && <Seta aberto={!!abertos[0]} cor="#fff" onClick={() => toggle(0)} />}
                </div>
                {c.heroExtra ? c.heroExtra(h) : (full || c.subSempre) && c.sub ? <div style={{ fontSize: 12, opacity: 0.9, marginTop: 4 }}>{c.sub(h)}</div> : null}
            </div>
            <div className="max-sm:!w-[96px] max-sm:!h-[96px]" style={{ width: 150, height: 150, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {V.logo && <img alt={`Logo ${h.nome}`} style={{ width: '100%', height: '100%', objectFit: 'contain', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.35))' }} src={V.logo} />}
            </div>
        </li>
    )
    const linhas = vis.slice(1).map((x, k) => {
        const i = k + 1, lg = visual(x.nome).logo
        return [
            <li key={'l' + i} className="flex items-center justify-between gap-2 p-2 px-4 border-b border-[#D9D9D9] rounded-md bg-white text-black">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="font-bold flex items-center gap-3">
                        <div style={{ minWidth: c.mov ? 34 : 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>{ps[i]}{c.mov && <MovPill d={c.mov(x, ps[i])} ref0={refAno} />}</div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {lg ? <img alt="" className="w-10 h-10 object-contain shrink-0" src={lg} /> : <div className="w-10 h-10 shrink-0" />}
                    </span>
                    <div className="flex flex-col min-w-0" style={{ marginRight: 14 }}>
                        <div className="font-bold text-sm">{x.nome}</div>
                        {(full || c.subSempre) && c.sub && c.sub(x) && <div className="font-light text-[13px]">{c.sub(x)}</div>}
                    </div>
                </div>
                <span className="font-bold text-lg shrink-0 flex items-center">{c.fmt(x)}{c.det && <Seta aberto={!!abertos[i]} cor="#000" onClick={() => toggle(i)} />}</span>
            </li>,
            <Det key={'d' + i} x={x} i={i} />,
        ]
    })
    const lista = <>{hero}<Det x={h} i={0} />{linhas}</>
    if (full) return (
        <>
            <ul className="flex flex-col" style={{ gap: 8 }}>{lista}</ul>
            {c.nota && <p className="text-center text-xs text-gray-500 mt-4">{c.nota}</p>}
        </>
    )
    return (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ alignSelf: 'flex-start' }} className="inline-block text-sm font-bold mb-2 bg-black text-white p-2 rounded-xl">{c.titulo}</h3>
            <ul className="flex flex-col" style={{ flex: 1 }}>{lista}</ul>
            {c.nota && <div className="text-[12px] text-gray-500 mt-1">{c.nota}</div>}
            {lst.length > 5 && <Link href={`${base}/stats?stat=${c.slug}`} className="block w-full text-center border border-black bg-white text-[17px] text-black font-bold py-1 mt-1 rounded-md hover:bg-[#C1C2C3]">Ver Mais</Link>}
        </div>
    )
}

function TopoVerMais({ titulo, pills, sel, base }: { titulo: string; pills: [string, string][]; sel: string; base: string }) {
    const router = useRouter()
    return (
        <div style={{ padding: '8px 0 12px', marginBottom: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', marginBottom: 12 }}>
                <button type="button" onClick={() => router.push(base)} className="flex items-center gap-1 font-bold text-sm hover:underline" style={{ justifySelf: 'start' }} aria-label="Voltar">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>Voltar
                </button>
                <h2 className="text-4xl font-extrabold italic uppercase tracking-[-1px] max-sm:text-2xl">{titulo}</h2><span />
            </div>
            <div className="grid grid-cols-4 gap-2 max-md:grid-cols-3 max-[480px]:grid-cols-2">
                {pills.map(([t, s]) => (
                    <Link key={s} href={`${base}/stats?stat=${s}`} replace scroll={false}
                        className={`py-3 px-4 rounded-md text-center font-bold italic uppercase text-lg tracking-[-1px] transition-all max-sm:text-sm max-sm:px-1 ${s === sel ? 'bg-[#63E300] text-black' : 'bg-black text-white hover:bg-[#373740]'}`}>{t}</Link>
                ))}
            </div>
        </div>
    )
}

// ---------------- detalhamentos ----------------

const DetLista = ({ titulo, linhas }: { titulo: string; linhas: { fim?: boolean; el: React.ReactNode }[] }) => (
    <div style={{ fontSize: 13 }}>
        <div style={{ fontWeight: 800, marginBottom: 6, fontSize: 12, letterSpacing: '.5px', textTransform: 'uppercase', color: '#6b7280' }}>{titulo}</div>
        {linhas.map((l, i) => <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'baseline', padding: '6px 0', borderTop: '1px solid #eee', color: l.fim ? '#dc2626' : undefined }}>{l.el}</div>)}
    </div>
)
const porAno = (x: TimeHistoria, so: boolean) => {
    const m: Record<number, string[]> = {}
    ;[...x.pc.values()].filter((e) => !so || e.po).sort((a, b) => a.comp.localeCompare(b.comp, 'pt')).forEach((e) => (m[e.ano] = m[e.ano] || []).push(e.comp))
    return Object.keys(m).sort().map((a) => ({ fim: false, el: <><span style={{ width: 48, fontWeight: 700 }}>{a}</span><span style={{ flex: 1 }}>{m[+a].join(' e ')}</span></> }))
}
const dBR = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4)
function DetSeq({ x }: { x: TimeHistoria }) {
    const lin = (g: TimeHistoria['jg'][number], i: number, fim: boolean) => {
        const cz = fim ? '#dc2626' : '#6b7280'
        return (
            <>
                <span style={{ width: 28, color: cz, textDecoration: fim ? 'line-through' : undefined }}>{i + 1}º</span>
                <span style={{ flex: 1 }}>{g.a === x.nome ? <b>{g.a}</b> : g.a} {g.pa} x {g.pb} {g.b === x.nome ? <b>{g.b}</b> : g.b}{g.wo ? ' (W.O.)' : ''}<span style={{ display: 'block', fontSize: 11.5, color: cz }}>{g.comp} {g.ano}</span></span>
                <span style={{ color: cz, whiteSpace: 'nowrap' }}>{dBR(g.d)}</span>
            </>
        )
    }
    const rows = x.seqJ.map((g, i) => ({ fim: false, el: lin(g, i, false) }))
    if (x.seqF) rows.push({ fim: true, el: lin(x.seqF, x.seqJ.length, true) })
    return <DetLista titulo={`Sequência de ${x.seq} ${x.seq === 1 ? 'vitória' : 'vitórias'}`} linhas={rows} />
}

function GraficoPos({ pts, nome }: { pts: [number, number][]; nome: string }) {
    if (pts.length < 2) return null
    const W = 760, H = 230, pl0 = 40, pr = 18, pt = 26, pb = 30
    const mx = Math.max(...pts.map((a) => a[1])), mn = Math.min(...pts.map((a) => a[1])), cur = pts[pts.length - 1]
    const top = 1, bot = Math.max(mx, 5)
    const X = (i: number) => pl0 + (W - pl0 - pr) * (pts.length === 1 ? 0.5 : i / (pts.length - 1))
    const Y = (v: number) => pt + (H - pt - pb) * ((v - top) / (bot - top))
    const ticks = [1]; const pas = bot > 12 ? 5 : bot > 6 ? 2 : 1
    for (let v = pas === 1 ? 2 : pas; v <= bot; v += pas) ticks.push(v)
    const melhores = pts.filter((a) => a[1] === mn).map((a) => a[0]), piores = pts.filter((a) => a[1] === mx).map((a) => a[0])
    return (
        <div style={{ marginTop: 22 }}>
            <div style={{ fontWeight: 800, marginBottom: 2, fontSize: 12, letterSpacing: '.5px', textTransform: 'uppercase', color: '#6b7280' }}>Posição no Rating ao longo dos anos</div>
            <div style={{ fontSize: 12.5, color: '#374151', marginBottom: 8 }}>Hoje: <b>{cur[1]}º</b> • Melhor posição: <b>{mn}º</b> ({melhores.join(', ')}) • Pior: <b>{mx}º</b> ({piores.join(', ')})</div>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`Posição do ${nome} no rating por ano`}>
                {ticks.map((v) => <g key={v}><line x1={pl0} x2={W - pr} y1={Y(v)} y2={Y(v)} stroke="#e5e7eb" /><text x={pl0 - 8} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="#6b7280">{v}º</text></g>)}
                <polyline fill="none" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={pts.map((a, i) => X(i) + ',' + Y(a[1])).join(' ')} />
                {pts.map((a, i) => {
                    const ult = i === pts.length - 1
                    return (
                        <g key={a[0]}>
                            <circle cx={X(i)} cy={Y(a[1])} r={ult ? 6 : 4} fill={ult ? '#63E300' : '#000'} stroke="#000" strokeWidth={ult ? 2.5 : 0}><title>{a[0]}: {a[1]}º</title></circle>
                            <text x={X(i)} y={Y(a[1]) - 10} textAnchor="middle" fontSize={ult ? 12 : 10.5} fontWeight={ult ? 800 : 700} fill="#000">{a[1]}º</text>
                            <text x={X(i)} y={H - 9} textAnchor="middle" fontSize="10" fill="#6b7280">&apos;{String(a[0]).slice(2)}</text>
                        </g>
                    )
                })}
            </svg>
        </div>
    )
}

function DetRating({ x, visual, pos }: { x: TimeRating; visual: Visual; pos: (n: string) => [number, number][] }) {
    const [todos, setTodos] = useState(false)
    const P = RT_PTS, E = x.ev
    const L: [string, string, number, number, Evento[]][] = ([
        ['Participação na fase de grupos', 'Cada edição disputada, em cada competição', x.ed, P.part, []],
        ['Vitórias', 'Qualquer jogo vencido, na fase de grupos ou nos playoffs', x.V, P.vit, []],
        ['Campeão', 'Venceu a final da competição', x.camp, P.camp, E.camp],
        ['Vice-campeão', 'Chegou à final e perdeu', x.vice, P.vice, E.vice],
        ['Eliminado nas semifinais', 'Perdeu a semifinal nacional', x.ex[4], P.semi, E.ex[4]],
        ['Eliminado nas finais de conferência', 'Perdeu a final de conferência (nos formatos antigos, as quartas de final)', x.ex[3], P.fconf, E.ex[3]],
        ['Eliminado nas semifinais de conferência', 'Perdeu a semifinal de conferência (nos formatos antigos, as oitavas de final)', x.ex[2], P.sconf, E.ex[2]],
        ['Eliminado no wild card', 'Perdeu a rodada de wild card, a primeira do mata-mata', x.ex[1], P.wc, E.ex[1]],
        ['Eliminado na fase preliminar', 'Disputou a fase de grupos e não se classificou aos playoffs', x.ex[0], P.prelim, E.ex[0]],
    ] as [string, string, number, number, Evento[]][]).filter((l) => l[2] > 0)
    const top3 = new Set(L.map((l, i) => [i, l[2] * l[3]]).sort((a, b) => b[1] - a[1]).slice(0, 3).map((a) => a[0]))
    const V = visual(x.nome), fg = corTexto(V.cor)
    const chip = (a: Evento, k: number) => {
        const st: React.CSSProperties = { display: 'inline-block', background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: 999, padding: '1px 9px', fontSize: 11, fontWeight: 700, color: '#374151', margin: '4px 4px 0 0' }
        return a.h ? <Link key={k} href={a.h} style={{ ...st, cursor: 'pointer' }}>{a.y}</Link> : <span key={k} style={st}>{a.y}</span>
    }
    return (
        <div style={{ fontSize: 13 }}>
            <div style={{ fontWeight: 800, marginBottom: 6, fontSize: 12, letterSpacing: '.5px', textTransform: 'uppercase', color: '#6b7280' }}>Detalhamento da pontuação</div>
            <div style={{ display: 'flex', gap: 8, padding: '4px 0', borderBottom: '2px solid #000', fontSize: 11, fontWeight: 800, letterSpacing: '.5px', textTransform: 'uppercase' }}>
                <span style={{ flex: 1 }}>Critério</span><span style={{ width: 44, textAlign: 'right' }}>QTD</span><span style={{ width: 56, textAlign: 'right' }}>PTS</span><span style={{ width: 64, textAlign: 'right' }}>Subtotal</span>
            </div>
            {L.map((l, i) => (
                <div key={i} className={top3.has(i) || todos ? '' : 'max-sm:hidden'} style={{ display: 'flex', gap: 8, padding: '8px 0', borderBottom: '1px solid #d1d5db' }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontWeight: 700 }}>{l[0]}</span>
                        <span style={{ display: 'block', fontSize: 11.5, color: '#6b7280', lineHeight: 1.35 }}>{l[1]}</span>
                        {l[4].length > 0 && <span style={{ display: 'block' }}>{l[4].map(chip)}</span>}
                    </span>
                    <span style={{ width: 44, textAlign: 'right', color: '#111', fontWeight: 600 }}>{f(l[2])}</span>
                    <span style={{ width: 56, textAlign: 'right', color: '#374151' }}>{f(l[3])}</span>
                    <span style={{ fontWeight: 800, width: 64, textAlign: 'right' }}>{f(l[2] * l[3])}</span>
                </div>
            ))}
            {!todos && L.length > 3 && <button type="button" onClick={() => setTodos(true)} className="sm:hidden" style={{ width: '100%', textAlign: 'center', padding: '10px 0', fontWeight: 800, fontSize: 13, borderBottom: '1px solid #d1d5db' }}>Ver tudo</button>}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: V.cor, color: fg, borderRadius: 8, padding: '12px 16px', marginTop: 12 }}>
                <span style={{ fontWeight: 800, letterSpacing: '.5px', textTransform: 'uppercase', fontSize: 12 }}>Total</span>
                <span style={{ fontSize: 22, fontWeight: 800, fontStyle: 'italic' }}>{f(x.R)} <span style={{ fontSize: 12, fontStyle: 'normal' }}>pontos</span></span>
            </div>
            <GraficoPos pts={pos(x.nome)} nome={x.nome} />
        </div>
    )
}

// ---------------- páginas ----------------

const ICN = {
    N: <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />,
    C: <><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" /></>,
    E: <path d="M5 21V4M5 4h12l-2 4 2 4H5" />,
}
const ChipTit = ({ ic, n, lb }: { ic: React.ReactNode; n: number; lb: string }) => (
    <div style={{ background: 'rgba(255,255,255,.18)', borderRadius: 8, padding: '5px 9px', textAlign: 'center', minWidth: 56 }}>
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ic}</svg>
        <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>{n}</div><div style={{ fontSize: 11, opacity: 0.9 }}>{lb}</div>
    </div>
)
const AnosChips = ({ txt }: { txt: string }) => {
    const a = (String(txt).match(/\d{2,4}/g) || []).map((y) => (y.length === 2 ? '20' + y : y))
    if (!a.length) return null
    return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6, maxWidth: '100%' }}>{a.map((y, i) => <span key={i} style={{ background: 'rgba(255,255,255,.18)', borderRadius: 8, padding: '2px 7px', fontSize: 11, fontWeight: 700 }}>{y}</span>)}</div>
}

function useAno() {
    const { ano } = useLigaAtiva()
    return Number(ano) || 2026
}

export function RankingTitulos() {
    const sp = useSearchParams()
    const sel = sp.get('stat')
    const ate = useAno()
    const { base, carregando } = useBaseHistoria()
    useEffect(() => { document.title = 'FABR Network - Ranking de Títulos' }, [])
    const dados = useMemo(() => (base ? titulosDados(base.times26, base.eds, base.canon, ate) : []), [base, ate])
    if (carregando || !base) return <div className="pt-10 text-center"><Loading /></div>

    const cats: Cat<TimeTitulos>[] = [
        { titulo: 'TOTAL', slug: 'total', um: 'título', plu: 'títulos', val: (x) => x.T, fmt: (x) => String(x.T), subSempre: true,
          sub: (x) => `${x.N.n} ${x.N.n <= 1 ? 'nacional' : 'nacionais'} • ${x.C.n} ${x.C.n <= 1 ? 'conferência' : 'conferências'} • ${x.E.n} ${x.E.n <= 1 ? 'estadual' : 'estaduais'}`,
          heroExtra: (x) => <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><ChipTit ic={ICN.N} n={x.N.n} lb="Nac." /><ChipTit ic={ICN.C} n={x.C.n} lb="Conf." /><ChipTit ic={ICN.E} n={x.E.n} lb="Est." /></div> },
        { titulo: 'NACIONAIS', slug: 'nacionais', um: 'título', plu: 'títulos', val: (x) => x.N.n, fmt: (x) => String(x.N.n), sub: (x) => x.N.a, subSempre: true, heroExtra: (x) => <AnosChips txt={x.N.a} /> },
        { titulo: 'CONFERÊNCIAS', slug: 'conferencias', um: 'título', plu: 'títulos', val: (x) => x.C.n, fmt: (x) => String(x.C.n), sub: (x) => x.C.a, subSempre: true, heroExtra: (x) => <AnosChips txt={x.C.a} /> },
        { titulo: 'ESTADUAIS', slug: 'estaduais', um: 'título', plu: 'títulos', val: (x) => x.E.n, fmt: (x) => String(x.E.n), sub: (x) => x.E.a, subSempre: true, heroExtra: (x) => <AnosChips txt={x.E.a} /> },
    ]
    const b = '/ranking/titulos'
    if (sel) {
        const c = cats.find((x) => x.slug === sel)
        if (!c) return <div className="px-3 pt-6 pb-20 text-center text-gray-500">Categoria não encontrada</div>
        return (
            <div className="px-3 pt-4 pb-20" style={{ maxWidth: 760, margin: '0 auto' }}>
                <TopoVerMais titulo="TÍTULOS" pills={cats.map((x) => [x.titulo, x.slug])} sel={sel} base={b} />
                <Bloco key={sel} c={c} dados={dados} visual={base.visual} full base={b} refAno={null} />
            </div>
        )
    }
    return (
        <div className="px-3 pt-6 pb-20">
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 max-md:grid-cols-1">{cats.map((c) => <Bloco key={c.slug} c={c} dados={dados} visual={base.visual} base={b} refAno={null} />)}</div>
        </div>
    )
}

export function RankingHistoriaPage() {
    const sp = useSearchParams()
    const sel = sp.get('stat')
    const ate = useAno()
    const { base, carregando } = useBaseHistoria()
    useEffect(() => { document.title = 'FABR Network - Ranking História' }, [])
    const calc = useMemo(() => {
        if (!base) return null
        const hist = historiaDados(base.eds, base.canon, ate)
        const rating = ratingDados(base.eds, base.canon, ate, hist)
        const tit = Object.fromEntries(titulosDados(base.times26, base.eds, base.canon, ate).map((t) => [t.nome, t]))
        const prev = anoAnterior(base.eds, ate)
        // ranking do ano anterior (R − pontos do ano) para as setas ▲▼
        const ant = rating.filter((x) => x.R - x.R26 > 0).sort((a, b) => (b.R - b.R26) - (a.R - a.R26))
        const pa: Record<string, number> = {}
        let p0 = 0
        ant.forEach((x, i) => { if (i === 0 || x.R - x.R26 !== ant[i - 1].R - ant[i - 1].R26) p0 = i + 1; pa[x.nome] = p0 })
        let posFn: ((n: string) => [number, number][]) | null = null
        const pos = (n: string) => { if (!posFn) posFn = posicoesRating(base.eds, base.canon, ate); return posFn(n) }
        return { hist, rating, tit, prev, pa, pos }
    }, [base, ate])
    if (carregando || !base || !calc) return <div className="pt-10 text-center"><Loading /></div>

    const { hist, rating, tit, prev, pa, pos } = calc
    const emJogos = (x: TimeHistoria) => 'em ' + pl(x.J, 'jogo', 'jogos')
    const per = (x: TimeHistoria) => (x.a0 === x.a1 ? String(x.a0) : `entre ${x.a0} e ${x.a1}`)
    const rec = (x: TimeHistoria) => `${pl(x.J, 'jogo', 'jogos')} • ${x.V}V ${x.D}D${x.E ? ' ' + x.E + 'E' : ''}`
    const q = (n: number, u: string, m: string) => n + ' ' + (n === 1 ? u : m)
    const catRating: Cat<TimeRating> = {
        titulo: 'RATING', slug: 'rating', um: 'ponto', plu: 'pontos', val: (x) => x.R, fmt: (x) => f(x.R),
        sub: (x) => { const t = tit[x.nome] ?? { N: { n: 0 }, C: { n: 0 }, E: { n: 0 } }; return `${q(t.N.n, 'nacional', 'nacionais')} • ${q(t.C.n, 'conferência', 'conferências')} • ${q(t.E.n, 'estadual', 'estaduais')}` },
        nota: prev ? `▲▼ posições ganhas ou perdidas em ${ate}, em relação ao ranking de ${prev}. NOVO: ainda não pontuava em ${prev}.` : undefined,
        mov: (x, p) => (!prev ? null : pa[x.nome] == null ? 'novo' : pa[x.nome] - p),
        det: (x) => <DetRating x={x} visual={base.visual} pos={pos} />,
    }
    const cats: Cat<TimeHistoria>[] = [
        { titulo: 'PARTICIPAÇÕES', slug: 'participacoes', um: 'temporada', plu: 'temporadas', val: (x) => x.np, fmt: (x) => f(x.np), sub: per, det: (x) => <DetLista titulo="Temporadas disputadas" linhas={porAno(x, false)} /> },
        { titulo: 'JOGOS', slug: 'jogos', um: 'jogo', plu: 'jogos', val: (x) => x.J, fmt: (x) => f(x.J), sub: per },
        { titulo: 'VITÓRIAS', slug: 'vitorias', um: 'vitória', plu: 'vitórias', val: (x) => x.V, fmt: (x) => f(x.V), sub: emJogos },
        { titulo: 'DERROTAS', slug: 'derrotas', um: 'derrota', plu: 'derrotas', val: (x) => x.D, fmt: (x) => f(x.D), sub: emJogos },
        { titulo: 'APROVEITAMENTO', slug: 'aproveitamento', um: '', plu: 'de aproveitamento', val: (x) => (x.J >= 10 ? x.ap : -1), fmt: (x) => (x.ap * 100).toFixed(1) + '%', sub: rec, nota: 'mínimo de 10 jogos' },
        { titulo: 'PONTOS +', slug: 'pontos-pro', um: 'ponto a favor', plu: 'pontos a favor', val: (x) => x.PF, fmt: (x) => f(x.PF), sub: emJogos },
        { titulo: 'PONTOS −', slug: 'pontos-contra', um: 'ponto sofrido', plu: 'pontos sofridos', val: (x) => x.PA, fmt: (x) => f(x.PA), sub: emJogos },
        { titulo: 'SALDO', slug: 'saldo', um: 'de saldo', plu: 'de saldo', val: (x) => x.saldo, fmt: (x) => (x.saldo > 0 ? '+' : '') + f(x.saldo), sub: (x) => `${f(x.PF)} pró • ${f(x.PA)} contra` },
        { titulo: 'PLAYOFFS', slug: 'playoffs', um: 'classificação', plu: 'classificações', val: (x) => x.npo, fmt: (x) => f(x.npo), sub: (x) => 'em ' + pl(x.np, 'temporada', 'temporadas'), det: (x) => <DetLista titulo="Classificações aos playoffs" linhas={porAno(x, true)} /> },
        { titulo: 'INVENCIBILIDADE', slug: 'sequencia', um: 'vitória seguida', plu: 'vitórias seguidas', val: (x) => x.seq, fmt: (x) => f(x.seq), sub: (x) => (x.sa === x.sb ? 'em ' + x.sa : 'entre ' + x.sa + ' e ' + x.sb), det: (x) => <DetSeq x={x} /> },
    ]
    const b = '/ranking/historia'
    const pills: [string, string][] = [['RATING', 'rating'], ...cats.map((c) => [c.titulo, c.slug] as [string, string])]
    if (sel) {
        const c = cats.find((x) => x.slug === sel)
        if (sel !== 'rating' && !c) return <div className="px-3 pt-6 pb-20 text-center text-gray-500">Categoria não encontrada</div>
        return (
            <div className="px-3 pt-4 pb-20" style={{ maxWidth: 760, margin: '0 auto' }}>
                <TopoVerMais titulo="HISTÓRIA" pills={pills} sel={sel} base={b} />
                {sel === 'rating'
                    ? <Bloco key="rating" c={catRating} dados={rating} visual={base.visual} full base={b} refAno={prev} />
                    : <Bloco key={sel} c={c!} dados={hist} visual={base.visual} full base={b} refAno={prev} />}
            </div>
        )
    }
    return (
        <div className="px-3 pt-6 pb-20">
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 max-md:grid-cols-1">
                <Bloco c={catRating} dados={rating} visual={base.visual} base={b} refAno={prev} />
                {cats.map((c) => <Bloco key={c.slug} c={c} dados={hist} visual={base.visual} base={b} refAno={prev} />)}
            </div>
            <p className="text-[12px] text-gray-500 mt-6">Acumulado de todas as competições de 2009 a {ate}{ate >= 2026 ? ' (Superliga D1 de 2026 incluída)' : ''}. Vitórias por W.O. contam como vitória, mas não somam pontos.</p>
        </div>
    )
}
