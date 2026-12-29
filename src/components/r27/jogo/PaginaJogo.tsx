"use client"

/**
 * Página do jogo (montarJogo + montarJogoStats do protótipo):
 * placar no topo e as abas Compacto · Play-by-Play · Game Stats · Box Score
 * (as abas ficam no SubMenu da barra superior). Dados: /superliga/jogo/:id (Jogo.detalhes).
 */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/libs/axios'
import { createSlug } from '@/utils/helpers/formatUrl'
import { corTexto, idYoutube, logoTime, luminancia, MESES } from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'

type Lado = { code: string; name: string; cor: string; logo: string }
type Pbp = ['s', number, number] | ['t', string] | [string, string, number | string, string, string, [string, string][]]
type Detalhes = {
    t: [string, string]; s: [number, number]; sub: string; ls?: [number[], number[]]
    pbp: Pbp[]; gs: [string, [string, string, string, string][]][]
    box: [string, unknown, [string, string[], string[][]][]][]
    compacto?: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JogoApi = any

const ABAS = ['compacto', 'play-by-play', 'game-stats', 'box-score']

const NumChip = ({ n }: { n: string }) => <span style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, color: '#6b7280', background: '#f1f1f1', borderRadius: 4, padding: '0 4px', verticalAlign: 1 }}>#{n}</span>

/** texto da jogada com os números de camisa (#12) em chip */
function TextoJogada({ s }: { s: string }) {
    const partes: React.ReactNode[] = []
    const re = /\s*\(#(\d+)\)|(^|[\s(])#(\d+)(?!\d)/g
    let ult = 0, m: RegExpExecArray | null, k = 0
    while ((m = re.exec(s))) {
        if (m[1]) { partes.push(s.slice(ult, m.index), ' ', <NumChip key={k++} n={m[1]} />) }
        else { partes.push(s.slice(ult, m.index) + m[2], <NumChip key={k++} n={m[3]} />) }
        ult = m.index + m[0].length
    }
    partes.push(s.slice(ult))
    return <>{partes}</>
}

const LogoJ = ({ t, s }: { t: Lado; s: number }) => t.logo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img alt="" src={t.logo} style={{ width: s, height: s, objectFit: 'contain', flexShrink: 0 }} />
    : <div style={{ width: s, height: s, flexShrink: 0 }} />

function Pills({ opts, ativo, onChange }: { opts: [string, string][]; ativo: string; onChange: (v: string) => void }) {
    return (
        <div className="jg-pills" style={{ display: 'grid', gridTemplateColumns: `repeat(${opts.length},minmax(0,1fr))`, gap: 8 }}>
            {opts.map((o) => (
                <button key={o[0]} type="button" onClick={() => onChange(o[0])}
                    className={`py-2 px-3 rounded-md text-center font-bold italic uppercase text-sm tracking-[-1px] transition-all truncate ${o[0] === ativo ? 'bg-[#63E300] text-black' : 'bg-black text-white hover:bg-[#373740]'}`}>{o[1]}</button>
            ))}
        </div>
    )
}

function LinhaPlacar({ d, T }: { d: Detalhes; T: Lado[] }) {
    const q = d.ls, th: React.CSSProperties = { padding: '8px 10px', textAlign: 'center', fontWeight: 800, fontSize: 12, letterSpacing: '.5px' }
    const cols = q ? ['1', '2', '3', '4', 'T'] : ['T']
    const titulo = d.sub.split('|').slice(1).join('•').replace(/\s*\(\d\d\/\d\d\/\d{4}\)\s*$/, '').trim() || 'PLACAR'
    return (
        <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid #e5e5e5' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr style={{ background: '#000', color: '#fff' }}>
                    <th style={{ ...th, textAlign: 'left' }}>{titulo}</th>
                    {cols.map((c, k) => <th key={c} style={{ ...th, color: k === cols.length - 1 ? '#63E300' : undefined }}>{c}</th>)}
                </tr></thead>
                <tbody>{[0, 1].map((i) => {
                    const vals = q ? [...q[i], d.s[i]] : [d.s[i]]
                    return (
                        <tr key={i} style={{ borderTop: '1px solid #e5e5e5' }}>
                            <td style={{ padding: '8px 10px' }}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><LogoJ t={T[i]} s={28} /><span style={{ fontWeight: 800, fontStyle: 'italic', textTransform: 'uppercase', fontSize: 13 }}>{T[i].name}</span></div></td>
                            {vals.map((v, k) => <td key={k} style={{ padding: '8px 10px', textAlign: 'center', fontWeight: k === vals.length - 1 ? 900 : 600, fontSize: k === vals.length - 1 ? 18 : 14 }}>{v}</td>)}
                        </tr>
                    )
                })}</tbody>
            </table>
        </div>
    )
}

const ehPonto = (x: string) => /^(Touchdown|Field Goal|Safety)$/i.test(x)

function PlayByPlay({ d, T }: { d: Detalhes; T: Lado[] }) {
    const [f, setF] = useState('todos')
    const itens: React.ReactNode[] = []
    d.pbp.forEach((e, i) => {
        if (e[0] === 's') { itens.push(<div key={i} style={{ background: '#63E300', color: '#000', textAlign: 'center', fontWeight: 900, fontStyle: 'italic', textTransform: 'uppercase', padding: '6px 10px', borderRadius: 6, margin: '8px 0', letterSpacing: '-.5px' }}>Placar &nbsp; {T[0].code} {e[1]} x {e[2]} {T[1].code}</div>); return }
        if (e[0] === 't') { itens.push(<div key={i} style={{ background: '#000', color: '#fff', textAlign: 'center', fontWeight: 800, fontStyle: 'italic', textTransform: 'uppercase', padding: '6px 10px', borderRadius: 6, margin: '8px 0', fontSize: 13 }}>{e[1]}</div>); return }
        const [, , n, team, res, plays] = e as [string, string, number | string, string, string, [string, string][]]
        const tm = T[0].name === team ? T[0] : T[1]
        if (f === 'pts' && !ehPonto(res)) return
        if ((f === '0' || f === '1') && T[+f].name !== team) return
        const fg = corTexto(tm.cor), ok = ehPonto(res)
        itens.push(
            <div key={i} style={{ border: '1px solid #e5e5e5', borderRadius: 8, overflow: 'hidden', marginTop: 10 }}>
                <div style={{ background: tm.cor, color: fg, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px' }}>
                    <LogoJ t={tm} s={30} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.85, letterSpacing: '.5px' }}>DRIVE {n}</div>
                        <div style={{ fontWeight: 900, fontStyle: 'italic', textTransform: 'uppercase', letterSpacing: '-.5px', lineHeight: 1.1 }}>{team}</div>
                    </div>
                    <span style={{ background: ok ? '#63E300' : '#000', color: ok ? '#000' : '#fff', fontWeight: 800, fontSize: 11, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>{res}</span>
                </div>
                {plays.map((p, k) => {
                    const m = p[1].match(/^(\(RZ\)\s*)?([^:.]{1,20}):\s+(.*)$/), chip = m && !/jardas?/i.test(m[2]) ? m[2] : '', rz = m && m[1], txt = m ? (chip ? m[3] : p[1]) : p[1]
                    const td = /Touchdown/.test(txt) && !/Tackle|^Passe incompleto/.test(txt.slice(0, 20)), tov = /interceptado|Fumble/.test(txt), fal = /^Falta/.test(txt)
                    return (
                        <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '7px 12px', borderTop: '1px solid #f0f0f0', borderLeft: `4px solid ${td ? '#63E300' : tov ? '#d11' : 'transparent'}`, background: td ? '#f4ffe8' : undefined }}>
                            <span style={{ color: '#9ca3af', fontSize: 11, fontWeight: 700, width: 26, flexShrink: 0, paddingTop: 3 }}>{p[0]}</span>
                            <div style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.45 }}>
                                {chip && <span style={{ display: 'inline-block', background: '#000', color: '#fff', fontWeight: 800, fontStyle: 'italic', fontSize: 11, padding: '1px 7px', borderRadius: 4, marginRight: 6 }}>{chip.toUpperCase()}</span>}
                                {rz && <span style={{ display: 'inline-block', background: '#63E300', color: '#000', fontWeight: 800, fontSize: 10, padding: '1px 6px', borderRadius: 4, marginRight: 6 }}>RED ZONE</span>}
                                {fal && <span style={{ display: 'inline-block', background: '#e5e5e5', fontWeight: 800, fontSize: 10, padding: '1px 6px', borderRadius: 4, marginRight: 6 }}>FALTA</span>}
                                <span style={{ fontWeight: td ? 700 : undefined }}><TextoJogada s={txt} /></span>
                            </div>
                        </div>
                    )
                })}
            </div>
        )
    })
    return (
        <>
            <Pills opts={[['todos', 'Todos'], ['pts', 'Pontuações'], ['0', T[0].code], ['1', T[1].code]]} ativo={f} onChange={setF} />
            {itens.length ? itens : <p className="text-center text-sm text-gray-500 py-8">Nenhuma jogada neste filtro.</p>}
        </>
    )
}

const numStat = (v: string) => { const m = String(v).match(/\((-?[\d.]+)%\)/) || String(v).match(/^(-?[\d.]+)%?$/); return m ? parseFloat(m[1]) : NaN }

function GameStats({ d, T }: { d: Detalhes; T: Lado[] }) {
    const bar = (a: string, b: string) => {
        const x = numStat(a), y = numStat(b)
        if (isNaN(x) || isNaN(y) || x < 0 || y < 0 || x + y === 0) return null
        const p = (x / (x + y)) * 100
        const c0 = T[0].cor, c1 = luminancia(T[0].cor) < 0.3 && luminancia(T[1].cor) < 0.3 ? '#63E300' : T[1].cor
        return <div style={{ display: 'flex', height: 5, borderRadius: 3, overflow: 'hidden', background: '#eee', marginTop: 5 }}><div style={{ width: `${p}%`, background: c0 }} /><div style={{ width: `${100 - p}%`, background: c1 }} /></div>
    }
    const lead = (a: string, b: string, k: number): React.CSSProperties => { const x = numStat(a), y = numStat(b); return !isNaN(x) && !isNaN(y) && (k ? y > x : x > y) ? { fontWeight: 900, color: '#000' } : { fontWeight: 600, color: '#4b5563' } }
    const BolaLogo = ({ t }: { t: Lado }) => <span style={{ background: '#fff', borderRadius: '50%', padding: 2, display: 'inline-flex' }}><LogoJ t={t} s={20} /></span>
    return (
        <>
            {d.gs.map(([titulo, rows]) => {
                let cat = ''
                return (
                    <div key={titulo} style={{ border: '1px solid #e5e5e5', borderRadius: 8, overflow: 'hidden', marginTop: 12 }}>
                        <div style={{ background: '#000', color: '#fff', padding: '8px 12px', fontWeight: 900, fontStyle: 'italic', textTransform: 'uppercase', letterSpacing: '-.5px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ color: '#63E300' }}>{titulo}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}><BolaLogo t={T[0]} />{T[0].code}<span style={{ opacity: 0.5 }}>x</span>{T[1].code}<BolaLogo t={T[1]} /></span>
                        </div>
                        {rows.map((r, k) => {
                            const [c, stat, a, b] = r
                            const novo = c && c !== cat; if (novo) cat = c
                            return (
                                <div key={k}>
                                    {novo && <div style={{ background: '#f1f1f1', fontWeight: 800, fontStyle: 'italic', textTransform: 'uppercase', fontSize: 12, padding: '5px 12px', letterSpacing: '.5px' }}>{c}</div>}
                                    <div style={{ padding: '8px 12px', borderTop: '1px solid #f0f0f0' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1fr', alignItems: 'center', gap: 6 }}>
                                            <div style={{ textAlign: 'left', fontSize: 15, ...lead(a, b, 0) }}>{a || '–'}</div>
                                            <div style={{ textAlign: 'center', fontSize: 12, color: '#374151' }}>{stat}</div>
                                            <div style={{ textAlign: 'right', fontSize: 15, ...lead(a, b, 1) }}>{b || '–'}</div>
                                        </div>
                                        {bar(a, b)}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )
            })}
        </>
    )
}

function BoxScore({ d, T }: { d: Detalhes; T: Lado[] }) {
    const [f, setF] = useState('0')
    const i = +f, bx = d.box.find((b) => b[0] === T[i].name) || d.box[i], tm = T[i]
    const th: React.CSSProperties = { padding: '7px 9px', textAlign: 'center', fontWeight: 800, fontSize: 11, letterSpacing: '.5px', whiteSpace: 'nowrap' }
    return (
        <>
            <Pills opts={[['0', T[0].name], ['1', T[1].name]]} ativo={f} onChange={setF} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, padding: '8px 12px', borderRadius: 8, background: tm.cor, color: corTexto(tm.cor) }}>
                <LogoJ t={tm} s={32} /><span style={{ fontWeight: 900, fontStyle: 'italic', textTransform: 'uppercase', letterSpacing: '-.5px', fontSize: 18 }}>{tm.name}</span>
            </div>
            {bx[2].map(([sec, cols, rows]) => (
                <div key={sec} style={{ border: '1px solid #e5e5e5', borderRadius: 8, overflow: 'hidden', marginTop: 12 }}>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead><tr style={{ background: '#000', color: '#fff' }}>
                                <th style={{ ...th, textAlign: 'left', color: '#63E300', fontSize: 13, fontStyle: 'italic', textTransform: 'uppercase', position: 'sticky', left: 0, background: '#000', minWidth: 170 }}>{sec}</th>
                                {cols.map((c) => <th key={c} style={th}>{c}</th>)}
                            </tr></thead>
                            <tbody>{rows.map((r, k) => {
                                const tot = r[0] === 'TOTAL', bg = tot ? '#e7e7e7' : k % 2 ? '#fafafa' : '#fff'
                                return (
                                    <tr key={k} style={{ background: bg, fontWeight: tot ? 900 : undefined, borderTop: '1px solid #eee' }}>
                                        <td style={{ padding: '7px 9px', position: 'sticky', left: 0, background: bg, whiteSpace: 'nowrap' }}>
                                            {tot ? 'TOTAL' : r[1] ? <><span style={{ fontWeight: 700 }}>{r[1]}</span> <NumChip n={r[0]} /></> : <span style={{ fontWeight: 700 }}>#{r[0]}</span>}
                                        </td>
                                        {r.slice(2).map((v, x) => <td key={x} style={{ padding: '7px 9px', textAlign: 'center', whiteSpace: 'nowrap' }}>{v}</td>)}
                                    </tr>
                                )
                            })}</tbody>
                        </table>
                    </div>
                </div>
            ))}
        </>
    )
}

function Compacto({ yt }: { yt: string | null }) {
    const [tocando, setTocando] = useState(false)
    if (!yt) return (
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12 }}>
            <div className="w-full aspect-video bg-black rounded-md flex items-center justify-center" style={{ maxWidth: 640 }}>
                <svg viewBox="0 0 24 24" className="w-16 h-16 text-white/80" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </div>
            <p className="text-sm text-gray-500 font-semibold">O compacto deste jogo será adicionado em breve</p>
        </div>
    )
    return (
        <div style={{ padding: 16 }} className="max-sm:!p-2">
            <div className="relative w-full bg-black rounded-md overflow-hidden" style={{ maxWidth: 960, margin: '0 auto', aspectRatio: '16/9', background: `#000 url(https://i.ytimg.com/vi/${yt}/hqdefault.jpg) center/cover no-repeat` }}>
                {tocando
                    ? <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title="Compacto da partida" style={{ width: '100%', height: '100%', border: 0, display: 'block' }} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                    : <button type="button" onClick={() => setTocando(true)} aria-label="Reproduzir compacto" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.25)', border: 0, cursor: 'pointer' }}>
                        <span style={{ width: 76, height: 76, borderRadius: '50%', background: '#63E300', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg viewBox="0 0 24 24" width="38" height="38" fill="#000"><path d="M8 5v14l11-7z" /></svg></span>
                    </button>}
            </div>
            <div style={{ maxWidth: 960, margin: '12px auto 0', textAlign: 'right' }}>
                <a href={`https://www.youtube.com/watch?v=${yt}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', background: '#000', color: '#fff', fontWeight: 900, fontStyle: 'italic', textTransform: 'uppercase', fontSize: 13, padding: '8px 14px', borderRadius: 8 }}>Assistir no YouTube ↗</a>
            </div>
        </div>
    )
}

export function PaginaJogo({ id, aba, divisao, temporada }: { id: string; aba?: string; divisao: string; temporada: string }) {
    const router = useRouter()
    const tab = ABAS.includes(aba ?? '') ? aba! : 'compacto'
    const { data: j, isLoading } = useQuery<JogoApi>({
        queryKey: ['jogo', id],
        queryFn: async () => (await api.get(`/superliga/jogo/${id}`)).data,
        staleTime: 1000 * 60 * 2,
    })

    useEffect(() => { if (j?.timeCasa) document.title = `FABR Network - ${j.timeCasa.sigla} x ${j.timeVisitante?.sigla}` }, [j])

    if (isLoading) return <div className="pt-10 text-center"><Loading /></div>

    const casa = j?.timeCasa, vis = j?.timeVisitante
    const det: Detalhes | null = j?.detalhes ?? null
    // placar do banco na ordem dos times do scout
    const d: Detalhes | null = det ? { ...det, s: det.s ?? (det.t.map((n) => (n === vis?.nome ? j.placarVisitante : n === casa?.nome ? j.placarCasa : null) ?? 0) as [number, number]) } : null
    const fin = String(j?.status ?? '').toUpperCase() === 'FINALIZADO'
    const temPlacar = j && j.placarCasa !== null && j.placarCasa !== undefined && (fin || j.placarCasa || j.placarVisitante)
    const iso = String(j?.dataJogo ?? ''), hh = iso.slice(11, 16)
    const [y, m, dd] = iso.slice(0, 10).split('-').map(Number)
    const local = j?.local && j.local !== 'A definir' ? j.local : ''
    const infos = j ? [`${dd} de ${MESES[m - 1]} de ${y}`, hh && hh !== '00:00' ? hh : '', local].filter(Boolean) : []
    const wo = /\bW\.?O\.?\b/i.test(j?.observacoes ?? '')
    const status = !j ? '' : wo ? 'W.O.' : fin ? 'FINAL' : String(j.status).charAt(0) + String(j.status).slice(1).toLowerCase()

    const lado = (t: JogoApi) => t ? (
        <Link href={`/${createSlug(t.nome)}`} className="flex flex-col items-center gap-3 w-56 hover:opacity-80 max-md:w-auto max-md:flex-1 max-md:min-w-0" style={{ color: 'inherit' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={`Logo ${t.nome}`} className="w-28 h-28 object-contain max-md:w-16 max-md:h-16" src={logoTime(t.logo)} />
            <div className="text-center font-extrabold italic uppercase tracking-[-1px] text-lg leading-tight max-md:text-sm">{t.nome}</div>
        </Link>
    ) : (
        <div className="flex flex-col items-center gap-2 w-56 max-md:w-auto max-md:flex-1"><div className="w-28 h-28 rounded-full bg-gray-200 max-md:w-16 max-md:h-16" /><div className="h-4 w-28 rounded bg-gray-200 max-md:w-16" /></div>
    )

    // lados do detalhe (ordem do scout) com cor/logo/sigla do banco
    const ladoDet = (nome: string): Lado => {
        const t = [casa, vis].find((x) => x?.nome === nome) ?? (nome === d?.t[0] ? casa : vis)
        return { code: t?.sigla ?? nome.slice(0, 3).toUpperCase(), name: nome, cor: t?.cor ?? 'rgb(40,40,40)', logo: logoTime(t?.logo) }
    }
    const T = d ? [ladoDet(d.t[0]), ladoDet(d.t[1])] : []
    const yt = d?.compacto ?? idYoutube(j?.videoUrl)

    return (
        <div className="px-3 pt-4 pb-20">
            <button type="button" onClick={() => (history.length > 1 ? router.back() : router.push(`/tabela/${divisao}/${temporada}/temporada-regular`))}
                className="flex items-center gap-1 font-bold text-sm hover:underline mb-4" style={{ width: 'fit-content' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>Voltar
            </button>
            <div className="bg-white rounded-lg shadow-lg p-6 flex items-center justify-between max-md:p-4 max-md:gap-2">
                {lado(casa)}
                <div className="flex flex-col items-center gap-1 shrink-0">
                    <div className="text-xs font-semibold text-gray-500">{status}</div>
                    <div className={`text-6xl font-extrabold italic tracking-[-3px] whitespace-nowrap max-md:text-4xl max-md:tracking-[-2px] ${j ? 'text-black' : 'text-gray-300'}`}>
                        {temPlacar ? <>{j.placarCasa} <span className="text-3xl align-middle max-md:text-xl">x</span> {j.placarVisitante}</> : '– x –'}
                    </div>
                    <div className="text-xs text-gray-500 text-center">{infos.map((x, i) => <div key={i}>{x}</div>)}</div>
                </div>
                {lado(vis)}
            </div>
            <div className="mt-4 bg-white rounded-lg shadow-lg min-h-[480px]" data-jogo={id} data-aba={tab}>
                {tab === 'compacto' ? <Compacto yt={yt} />
                    : !d ? <div style={{ padding: '64px 16px', textAlign: 'center' }} className="text-gray-500 font-semibold">As estatísticas deste jogo ainda não foram adicionadas</div>
                        : (
                            <div style={{ padding: 16 }} className="max-sm:!p-2">
                                <LinhaPlacar d={d} T={T} />
                                <div style={{ marginTop: 14 }}>
                                    {tab === 'play-by-play' ? <PlayByPlay d={d} T={T} /> : tab === 'game-stats' ? <GameStats d={d} T={T} /> : <BoxScore d={d} T={T} />}
                                </div>
                            </div>
                        )}
            </div>
        </div>
    )
}
