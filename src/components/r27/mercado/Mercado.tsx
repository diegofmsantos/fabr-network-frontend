"use client"

/** Mercado (montarMercado do protótipo): movimentações da temporada, em carrossel/lista e por time */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/libs/axios'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useTimes } from '@/hooks/useTimes'
import { useTimesHistoricos } from '@/utils/historico'
import { logoTime } from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'

type Mov = {
    id: number; ordem: number; nome: string; posicao: string; timeSigla: string | null; clube: string | null; pais: string | null
    situacao: string; origemSigla: string | null; origemClube: string | null; origemPais: string | null; permanece: boolean; imagem: string | null; instagram: string | null
}

const SIT: Record<string, string> = { C: 'CONTRATADO', V: 'DE VOLTA', R: 'RENOVOU', E: 'INTERNACIONAL', S: 'DE SAÍDA', P: 'PROMOVIDO', M: 'PROMOVIDA' }

const faixas = (cores: string[], vertical?: boolean) => cores.map((c, i) => vertical
    ? <rect key={i} x={i * 10} width="10" height="20" fill={c} />
    : <rect key={i} y={(i * 20) / 3} width="30" height={20 / 3 + 0.1} fill={c} />)
const BANDEIRA: Record<string, React.ReactNode> = {
    'Alemanha': faixas(['#000', '#d00', '#ffce00']),
    'Hungria': faixas(['#cd2a3e', '#fff', '#436f4d']),
    'França': faixas(['#002395', '#fff', '#ed2939'], true),
    'Itália': faixas(['#008c45', '#f4f5f0', '#cd212a'], true),
    'Espanha': <><rect width="30" height="20" fill="#aa151b" /><rect y="5" width="30" height="10" fill="#f1bf00" /></>,
    'Polônia': <><rect width="30" height="10" fill="#fff" /><rect y="10" width="30" height="10" fill="#dc143c" /></>,
    'Suíça': <><rect width="30" height="20" fill="#d52b1e" /><path d="M13 4h4v4h4v4h-4v4h-4v-4H9V8h4z" fill="#fff" /></>,
    'Inglaterra': <><rect width="30" height="20" fill="#fff" /><path d="M13 0h4v8h13v4H17v8h-4v-8H0V8h13z" fill="#ce1124" /></>,
    'Portugal': <><rect width="30" height="20" fill="#da291c" /><rect width="12" height="20" fill="#046a38" /><circle cx="12" cy="10" r="4" fill="#ffe900" /></>,
    'México': faixas(['#006847', '#fff', '#ce1126'], true),
    'China': <><rect width="30" height="20" fill="#de2910" /><path d="M6 3l1.2 3.6H11L8 8.8l1.1 3.6L6 10.2l-3.1 2.2L4 8.8 1 6.6h3.8z" fill="#ffde00" /></>,
    'República Tcheca': <><rect width="30" height="10" fill="#fff" /><rect y="10" width="30" height="10" fill="#d7141a" /><path d="M0 0L15 10L0 20z" fill="#11457e" /></>,
    'EUA': <><rect width="30" height="20" fill="#fff" /><path d="M0 1h30M0 4h30M0 7h30M0 10h30M0 13h30M0 16h30M0 19h30" stroke="#b22234" strokeWidth="1.5" /><rect width="13" height="10" fill="#3c3b6e" /></>,
}
const Bandeira = ({ pais }: { pais: string }) => <svg role="img" aria-label={pais} width="30" height="20" viewBox="0 0 30 20" style={{ flex: 'none', borderRadius: 3 }}>{BANDEIRA[pais]}</svg>
const BandeiraBR = () => (
    <svg role="img" aria-label="Brasil" width="24" height="17" viewBox="0 0 28 20" style={{ position: 'absolute', left: 6, top: 6, borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,.45)' }}>
        <rect width="28" height="20" fill="#009b3a" /><path d="M14 2.5 25.5 10 14 17.5 2.5 10z" fill="#fedf00" /><circle cx="14" cy="10" r="4.3" fill="#002776" />
    </svg>
)
const SetaMov = ({ sobe }: { sobe: boolean }) => (
    <span role="img" aria-label={sobe ? 'Foi para' : 'Saiu de'} title={sobe ? 'Foi para' : 'Saiu de'} style={{ flex: 'none', display: 'inline-flex', width: 20, height: 20, borderRadius: '50%', background: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={sobe ? '#0a9d48' : '#e11d1d'} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"><path d={sobe ? 'M12 20V5M5 11l7-7 7 7' : 'M12 4v15M5 13l7 7 7-7'} /></svg>
    </span>
)

function Slides({ i0, arts, fechar }: { i0: number; arts: string[]; fechar: () => void }) {
    const [i, setI] = useState(i0)
    const n = arts.length
    const vai = useCallback((k: number) => setI(((k % n) + n) % n), [n])
    useEffect(() => {
        const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar(); else if (e.key === 'ArrowRight') vai(i + 1); else if (e.key === 'ArrowLeft') vai(i - 1) }
        document.addEventListener('keydown', tecla); return () => document.removeEventListener('keydown', tecla)
    }, [i, vai, fechar])
    const [x0, setX0] = useState<number | null>(null)
    const btn = (rot: string, txt: string, st: React.CSSProperties, onClick: () => void, esconde?: boolean) => (
        <button aria-label={rot} onClick={onClick} style={{ position: 'absolute', width: 48, height: 48, borderRadius: '50%', background: '#fff', color: '#000', fontSize: 24, fontWeight: 800, border: 0, cursor: 'pointer', display: esconde ? 'none' : undefined, ...st }}>{txt}</button>
    )
    return (
        <div onClick={(e) => { if (e.target === e.currentTarget) fechar() }} onTouchStart={(e) => setX0(e.touches[0].clientX)}
            onTouchEnd={(e) => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) vai(i + (d < 0 ? 1 : -1)) }}
            style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src={arts[i]} className="max-sm:!max-w-[calc(100vw-24px)]" style={{ maxHeight: '88vh', maxWidth: 'calc(100vw - 144px)', borderRadius: 12 }} />
            {btn('Anterior', '‹', { left: 16, top: 'calc(50% - 24px)' }, () => vai(i - 1), n < 2)}
            {btn('Próxima', '›', { right: 16, top: 'calc(50% - 24px)' }, () => vai(i + 1), n < 2)}
            {btn('Fechar', '✕', { right: 16, top: 16 }, fechar)}
            <div style={{ position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', color: '#fff', fontWeight: 700 }}>{i + 1} / {n}</div>
        </div>
    )
}

export function Mercado() {
    const { ano } = useLigaAtiva()
    const [aba, setAba] = useState<'ultimas' | 'times'>('ultimas')
    const [modo, setModo] = useState<'carrossel' | 'lista'>('carrossel')
    const [grupo, setGrupo] = useState<string | null>(null)
    const [slide, setSlide] = useState<number | null>(null)
    useEffect(() => { setGrupo(null) }, [ano])
    useEffect(() => { document.title = 'FABR Network - Mercado' }, [])

    const mq = useQuery<Mov[]>({ queryKey: ['mercado', ano], queryFn: async () => (await api.get(`/mercado/${ano}`)).data, staleTime: 1000 * 60 * 5 })
    const t26 = useTimes('2026', 'D1')
    const th = useTimesHistoricos()
    const porSigla = useMemo(() => Object.fromEntries((t26.data ?? []).map((t) => [t.sigla, t])), [t26.data])
    const nomeTime = (c: string) => porSigla[c]?.nome ?? c
    const logo = (c: string | null) => !c ? '' : porSigla[c]?.logo ? logoTime(porSigla[c].logo) : th.data?.[c]?.logo ?? ''
    const corDe = (m: Mov) => (m.pais ? '#8c6a14' : (m.timeSigla && porSigla[m.timeSigla]?.cor) || '#14406b')
    const grupoDe = (m: Mov) => (m.pais ? 'Exterior' : m.timeSigla ?? m.clube ?? '')

    if (mq.isLoading) return <div className="pt-10 text-center"><Loading /></div>
    const todos = mq.data ?? []
    const itens = grupo ? todos.filter((m) => grupoDe(m) === grupo) : todos
    const grade = aba === 'times' && !grupo

    const Lado = ({ nome, pais, cod }: { nome?: string; pais?: string | null; cod?: string | null }) => {
        const lg = logo(cod ?? null)
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                {pais ? <Bandeira pais={pais} /> : lg ? <span style={{ display: 'inline-flex', background: '#fff', borderRadius: 6, padding: 2, flex: 'none' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="" src={lg} style={{ width: 24, height: 24, objectFit: 'contain' }} /></span> : null}
                {nome && <span>{nome}</span>}
            </span>
        )
    }
    const Linha = ({ sobe, children }: { sobe: boolean; children: React.ReactNode }) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}><SetaMov sobe={sobe} />{children}</span>
    const Clube = ({ m }: { m: Mov }) => {
        const atual = m.timeSigla ? <Lado nome={nomeTime(m.timeSigla)} cod={m.timeSigla} /> : <Lado nome={m.clube ?? ''} pais={m.pais} cod={m.clube} />
        const origem = m.origemSigla ? <Lado nome={nomeTime(m.origemSigla)} cod={m.origemSigla} />
            : m.origemClube || m.origemPais ? <Lado nome={m.origemClube ?? ''} pais={m.origemPais} cod={m.origemClube} />
                : <span style={{ opacity: 0.65 }}>Origem não informada</span>
        const partes = m.situacao === 'P' || m.situacao === 'M' || m.situacao === 'R' ? [atual]
            : m.permanece ? [atual, <span key="p" style={{ opacity: 0.65 }}>permanece no clube</span>]
                : m.situacao === 'S' ? [<Linha key="o" sobe={false}>{origem}</Linha>, <Linha key="d" sobe><span style={{ opacity: 0.65 }}>Destino não anunciado</span></Linha>]
                    : [<Linha key="o" sobe={false}>{origem}</Linha>, <Linha key="d" sobe>{atual}</Linha>]
        return (
            <div style={{ display: 'flex', fontSize: 13, ...(modo === 'lista' ? { alignItems: 'center', flexWrap: 'wrap', gap: 18 } : { flexDirection: 'column', alignItems: 'flex-start', gap: 6 }) }}>
                {partes.map((p, i) => <span key={i} style={{ display: 'contents' }}>{p}</span>)}
            </div>
        )
    }
    const Selo = ({ m }: { m: Mov }) => <span className="inline-block rounded-full font-extrabold" style={{ background: 'rgba(255,255,255,.18)', padding: '5px 14px', fontSize: 12 }}>{SIT[m.situacao] ?? m.situacao}</span>
    // a foto do atleta ocupa a metade esquerda da arte
    const Foto = ({ m, w, h }: { m: Mov; w: string; h: string }) => (
        <div style={{ width: w, height: h, overflow: 'hidden', borderRadius: 10, flex: 'none', position: 'relative', background: '#000' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {m.imagem && <img alt={m.nome} loading="lazy" src={m.imagem} style={{ position: 'absolute', left: 0, top: 0, height: '100%', maxWidth: 'none', minWidth: '222%', objectFit: 'cover', objectPosition: 'left top' }} />}
            {m.pais && <BandeiraBR />}
        </div>
    )
    const abrir = (m: Mov) => { if (m.instagram) window.open(m.instagram, '_blank', 'noopener'); else setSlide(itens.indexOf(m)) }
    const Mais = ({ m }: { m: Mov }) => <button onClick={() => abrir(m)} className="font-bold" style={{ textDecoration: 'underline', fontSize: 13 }}>Saiba mais ＋</button>
    const Marca = ({ m }: { m: Mov }) => {
        if (m.situacao === 'S') return null
        const st: React.CSSProperties = { position: 'absolute', right: -40, bottom: -36, width: 240, height: 240, objectFit: 'contain', opacity: 0.2, pointerEvents: 'none', zIndex: -1 }
        const src = m.pais ? '/assets/ui/mapa-mundi-branco.svg' : logo(m.timeSigla ?? m.clube)
        // eslint-disable-next-line @next/next/no-img-element
        return src ? <img alt="" aria-hidden="true" src={src} style={{ ...st, filter: m.pais ? undefined : 'drop-shadow(0 0 6px rgba(255,255,255,.7))' }} /> : null
    }
    const Pilula = ({ on, txt, onClick }: { on: boolean; txt: string; onClick: () => void }) => (
        <button onClick={onClick} className={`rounded-full font-extrabold italic border ${on ? 'bg-black text-white border-black' : 'bg-white text-black border-gray-300 hover:border-black'}`} style={{ padding: '8px 20px' }}>{txt}</button>
    )
    const BotaoModo = ({ v, t }: { v: 'carrossel' | 'lista'; t: string }) => (
        <button type="button" onClick={() => setModo(v)} title={t} aria-label={t} aria-pressed={v === modo}
            className={v === modo ? 'bg-black text-white' : 'bg-white text-black border border-gray-200 hover:border-black'}
            style={{ width: 40, height: 40, flex: 'none', borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d={v === 'lista' ? 'M3 4h14v2.4H3zM3 8.8h14v2.4H3zM3 13.6h14V16H3z' : 'M2 5h2.6v10H2zM6 3.5h8v13H6zM15.4 5H18v10h-2.6z'} /></svg>
        </button>
    )

    let corpo: React.ReactNode
    if (!todos.length) corpo = <p className="text-gray-500 text-center" style={{ padding: '40px 0' }}>Sem movimentações em {ano}.</p>
    else if (grade) {
        const n: Record<string, number> = {}
        todos.forEach((m) => { const g = grupoDe(m); n[g] = (n[g] || 0) + 1 })
        const gs = Object.keys(n).sort((a, b) => Number(a === 'Exterior') - Number(b === 'Exterior') || nomeTime(a).localeCompare(nomeTime(b), 'pt'))
        corpo = (
            <div className="grid grid-cols-4 max-md:grid-cols-3 max-[480px]:grid-cols-2" style={{ gap: 14 }}>
                {gs.map((g) => (
                    <button key={g} onClick={() => setGrupo(g)} className="bg-white rounded-xl border border-gray-200 hover:border-black" style={{ padding: '18px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {logo(g) ? <img alt="" src={logo(g)} style={{ width: 64, height: 64, objectFit: 'contain' }} /> : g === 'Exterior' ? <img alt="Mapa-múndi" src="/assets/ui/mapa-mundi.svg" style={{ width: 96, height: 64 }} /> : <span style={{ fontSize: 44, lineHeight: '64px' }}>🏈</span>}
                        <span className="font-extrabold italic text-center">{nomeTime(g)}</span>
                        <span className="text-xs text-gray-500">{n[g]} {n[g] === 1 ? 'movimentação' : 'movimentações'}</span>
                    </button>
                ))}
            </div>
        )
    } else if (modo === 'lista') corpo = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {itens.map((m) => (
                <div key={m.id} className="rounded-xl text-white max-sm:!flex-wrap max-sm:!gap-3" style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '12px 16px', background: corDe(m) }}>
                    <Foto m={m} w="88px" h="108px" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="font-extrabold text-lg leading-tight">{m.nome}</div>
                        <div style={{ fontSize: 12, opacity: 0.85, marginBottom: 6 }}>{m.posicao}</div>
                        <Clube m={m} />
                    </div>
                    <div style={{ flex: 'none' }}><Selo m={m} /></div>
                    <div className="max-sm:!w-auto" style={{ flex: 'none', width: 110, textAlign: 'center' }}><Mais m={m} /></div>
                </div>
            ))}
        </div>
    )
    else corpo = (
        <div className="grid grid-cols-4 max-lg:grid-cols-3 max-md:grid-cols-2 max-[420px]:grid-cols-1" style={{ gap: 14 }}>
            {itens.map((m) => (
                <div key={m.id} className="rounded-xl text-white" style={{ display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative', overflow: 'hidden', isolation: 'isolate', padding: 10, background: corDe(m) }}>
                    <Marca m={m} />
                    <Foto m={m} w="100%" h="230px" />
                    <div style={{ margin: '10px 0 6px' }}><Selo m={m} /></div>
                    <div className="font-extrabold leading-tight">{m.nome}</div>
                    <div style={{ fontSize: 12, opacity: 0.85, marginBottom: 8 }}>{m.posicao}</div>
                    <Clube m={m} />
                    <div style={{ marginTop: 'auto', paddingTop: 10 }}><Mais m={m} /></div>
                </div>
            ))}
        </div>
    )

    return (
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 12px 96px' }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 20, gap: 12 }}><h1 className="font-extrabold italic uppercase text-3xl">Mercado</h1></div>
            <div className="flex items-center justify-between flex-wrap" style={{ marginBottom: 16, gap: 12 }}>
                <div className="flex gap-2">
                    <Pilula on={aba === 'ultimas'} txt="Últimas" onClick={() => { setAba('ultimas'); setGrupo(null) }} />
                    <Pilula on={aba === 'times'} txt="Times" onClick={() => { setAba('times'); setGrupo(null) }} />
                </div>
                {!grade && <div className="flex items-center gap-2"><span className="text-sm font-bold" style={{ marginRight: 4 }}>Modo de visualização</span><BotaoModo v="carrossel" t="Carrossel" /><BotaoModo v="lista" t="Lista" /></div>}
            </div>
            {grupo && <div className="flex items-center gap-3" style={{ marginBottom: 14 }}><button onClick={() => setGrupo(null)} className="text-sm font-bold" style={{ textDecoration: 'underline' }}>← Todos os times</button><span className="font-extrabold italic text-xl">{nomeTime(grupo)}</span></div>}
            {corpo}
            {slide !== null && <Slides i0={slide} arts={itens.map((m) => m.imagem ?? '')} fechar={() => setSlide(null)} />}
        </div>
    )
}
