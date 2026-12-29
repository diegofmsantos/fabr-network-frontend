"use client"

/** Rankings de jogadores e de times: home (top 5 por estatística) e "Ver Mais" (lista completa) */
import Link from 'next/link'
import { useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useTimes } from '@/hooks/useTimes'
import { createSlug } from '@/utils/helpers/formatUrl'
import { capaceteTime, logoTime } from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'
import { Camisa } from '@/components/r27/time/ListaJogadores'
import type { Time } from '@/types'
import { BLOCOS, CATS, Cat, LinhaRk, NOTA, catDoSlug, listaRanking, useBoxLiga, useFonteDados, useModoRanking } from './dados'

function useBaseRanking() {
    const { modo } = useModoRanking()
    const box = useBoxLiga(modo)
    const ativo = !!box.ano, temporada = box.ano
    const tq = useTimes(box.ano || '2026', box.div)
    const times = useMemo(() => Object.fromEntries((tq.data ?? []).map((t) => [t.nome, t])) as Record<string, Time>, [tq.data])
    return { ativo, temporada, box, times, carregando: box.isLoading || tq.isLoading }
}

const LogoT = ({ t }: { t?: Time }) => t?.logo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img alt="" className="w-10 h-10 object-contain shrink-0" src={logoTime(t.logo)} />
    : <div className="w-10 h-10 shrink-0" />

/** "Rondonópolis Hawks" fica numa linha; nomes de 3 palavras quebram antes da última (nm3) */
const NomeTimeHero = ({ nome }: { nome: string }) => {
    const w = nome.split(' ')
    return w.length === 3
        ? <h4 className="text-2xl font-extrabold italic uppercase leading-6" style={{ whiteSpace: 'nowrap' }}>{w.slice(0, 2).join(' ')}<br />{w[2]}</h4>
        : <h4 className="text-2xl font-extrabold italic uppercase leading-6 max-w-[170px]">{nome}</h4>
}

export function SeletorTemporada() {
    const { ano } = useFonteDados()
    const { modo, setModo } = useModoRanking()
    if (ano !== '2026') return null
    return (
        <div style={{ display: 'flex', gap: 26, alignItems: 'center', justifyContent: 'center', margin: '0 0 32px', flexWrap: 'wrap', rowGap: 10 }}>
            {([['regular', 'Temporada Regular'], ['inteira', 'Temporada Inteira']] as const).map(([v, tx]) => (
                <button key={v} type="button" onClick={() => setModo(v)} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 700, fontSize: 14, userSelect: 'none' }}>
                    <span style={{ width: 22, height: 22, border: '2px solid #000', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: modo === v ? '#63E300' : '#fff' }}>
                        {modo === v && <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}
                    </span>{tx}
                </button>
            ))}
        </div>
    )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const camisaDe = (t: Time | undefined, nome: string) => ((t?.jogadores ?? []) as any[]).find((j) => j.nome === nome)?.camisa as string | undefined

function HeroJogador({ x, t, href, grande }: { x: LinhaRk; t?: Time; href: string; grande?: boolean }) {
    const { ano } = useFonteDados()
    const p = x.nome.split(' '), first = p.length > 1 ? p[0] : '', last = p.length > 1 ? p.slice(1).join(' ') : x.nome
    return (
        <li className="flex items-center justify-between p-2 px-4 rounded-md shadow-lg text-white" style={{ backgroundColor: t?.cor || '#222', justifyContent: grande ? 'space-around' : undefined }}>
            <div className="flex flex-col justify-center min-w-0">
                <p className="text-[25px] font-bold">1</p>
                <Link href={href}><h4 className="font-bold flex flex-col leading-tight">
                    <span className="text-[12px] font-extrabold italic leading-4 uppercase">{first}</span>
                    <span className="text-2xl font-extrabold italic leading-4 uppercase max-sm:text-xl">{last}</span>
                </h4></Link>
                <div className="flex items-center gap-1 min-w-32 my-1"><LogoT t={t} /><p className="text-xs">{x.time}</p></div>
                <span className="font-extrabold italic text-[40px] max-sm:text-[32px]">{x.valor}</span>
            </div>
            <div className="w-[200px] h-[200px] flex items-center justify-center shrink-0 max-sm:w-[120px] max-sm:h-[150px]">
                <div style={{ filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.35))' }}><Camisa className="h-[190px] object-contain max-sm:h-[130px]" time={x.time} arquivo={camisaDe(t, x.nome)} ano={ano} /></div>
            </div>
        </li>
    )
}

function HeroTime({ x, t, grande }: { x: LinhaRk; t?: Time; grande?: boolean }) {
    const cap = capaceteTime(t?.capacete)
    return (
        <li className="flex items-center justify-between p-2 px-4 rounded-md shadow-lg text-white" style={{ backgroundColor: t?.cor || '#222', justifyContent: grande ? 'space-around' : undefined }}>
            <div className="flex flex-col justify-center min-w-0">
                <p className="text-[25px] font-bold">1</p>
                <NomeTimeHero nome={x.nome} />
                <div className="my-1"><LogoT t={t} /></div>
                <span className="font-extrabold italic text-[40px] max-sm:text-[32px]">{x.valor}</span>
            </div>
            <div className="w-[200px] h-[200px] flex items-center justify-center shrink-0 max-sm:w-[120px] max-sm:h-[150px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {cap && <img alt="" className="w-full h-full object-contain" src={cap} />}
            </div>
        </li>
    )
}

const hrefJogador = (x: LinhaRk) => `/${createSlug(x.time)}/${createSlug(x.nome)}`

function Linha({ pos, t, nome, sub, valor, href, larga }: { pos: number; t?: Time; nome: string; sub?: string; valor: string; href?: string; larga?: boolean }) {
    const conteudo = (
        <>
            <div className="flex items-center gap-3 min-w-0" style={larga ? { width: '50%', justifyContent: 'center' } : undefined}>
                <span className="font-bold flex items-center gap-3"><div className={larga ? 'w-6 text-center' : ''}>{pos}</div><LogoT t={t} /></span>
                <div className={`flex flex-col min-w-0 ${larga ? 'flex-1' : ''}`}>
                    <div className="font-bold text-sm">{nome}</div>
                    {sub && <div className="font-light text-[13px]">{sub}</div>}
                </div>
            </div>
            <span className="font-bold text-lg shrink-0" style={larga ? { width: '50%', textAlign: 'center' } : undefined}>{valor}</span>
        </>
    )
    const cls = 'flex items-center justify-between gap-2 p-2 px-4 border-b border-[#D9D9D9] rounded-md bg-white text-black'
    return href ? <li><Link href={href} className={cls}>{conteudo}</Link></li> : <li className={cls}>{conteudo}</li>
}

const Indisponivel = () => (
    <div className="px-3 pt-6 pb-20"><div className="rounded-lg border border-gray-300 bg-white px-4 py-12 text-center text-gray-500 text-sm">Os rankings de jogadores e times estão disponíveis a partir de 2024</div></div>
)

export function RankingHome({ times: deTimes }: { times: boolean }) {
    const router = useRouter()
    const { ativo, box, times, carregando } = useBaseRanking()
    const { cat, setCat } = useModoRanking()
    const c = (CATS.includes(cat as Cat) ? cat : 'PASSE') as Cat
    useEffect(() => { document.title = `FABR Network - Ranking de ${deTimes ? 'Times' : 'Jogadores'}` }, [deTimes])
    if (!ativo) return <Indisponivel />

    const base = deTimes ? '/ranking/times/stats?stat=' : '/ranking/stats?stat='
    const blocos = BLOCOS[c].map(([titulo, slug]) => ({ titulo, slug, l: listaRanking(box.data, slug, !deTimes) })).filter((b) => b.l.length)

    return (
        <div className="px-3 pt-6 pb-20">
            <SeletorTemporada />
            <div className="grid grid-cols-4 gap-2 mb-6 max-md:grid-cols-3 max-[480px]:grid-cols-2">
                {CATS.map((k) => (
                    <button key={k} type="button" onClick={() => setCat(k)}
                        className={`py-3 px-4 rounded-md text-center font-bold italic uppercase text-lg tracking-[-1px] transition-all max-sm:text-base max-sm:px-2 ${k === c ? 'bg-[#63E300] text-black' : 'bg-black text-white hover:bg-[#373740]'}`}>{k}</button>
                ))}
            </div>
            {carregando ? <div className="text-center pt-6"><Loading /></div> : (
                <div className="grid grid-cols-2 gap-x-6 gap-y-8 max-md:grid-cols-1">
                    {blocos.map((b) => (
                        <div key={b.slug}>
                            <h3 className="inline-block text-sm font-bold mb-2 bg-black text-white p-2 rounded-xl">{b.titulo}</h3>
                            <ul className="flex flex-col cursor-pointer" onClick={() => router.push(base + b.slug)}>
                                {deTimes ? <HeroTime x={b.l[0]} t={times[b.l[0].nome]} /> : <HeroJogador x={b.l[0]} t={times[b.l[0].time]} href={base + b.slug} />}
                                {b.l.slice(1, 5).map((x, i) => <Linha key={i} pos={i + 2} t={times[x.time]} nome={x.nome} sub={deTimes ? undefined : x.time} valor={x.valor} />)}
                            </ul>
                            <Link href={base + b.slug} className="block w-full text-center border border-black bg-white text-[17px] text-black font-bold py-1 mt-1 rounded-md hover:bg-[#C1C2C3]">Ver Mais</Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export function RankingStats({ times: deTimes }: { times: boolean }) {
    const router = useRouter()
    const sp = useSearchParams()
    const slug = sp.get('stat') ?? ''
    const { ativo, box, times, carregando } = useBaseRanking()
    const { setCat } = useModoRanking()
    const cat = catDoSlug(slug)
    useEffect(() => { document.title = `FABR Network - Ranking de ${deTimes ? 'Times' : 'Jogadores'}` }, [deTimes])
    if (!ativo) return <Indisponivel />
    if (!cat) return <div className="px-3 pt-6 pb-20 text-center text-gray-500">Estatística não encontrada</div>

    const base = deTimes ? '/ranking/times/stats?stat=' : '/ranking/stats?stat='
    const l = listaRanking(box.data, slug, !deTimes)
    const pills = BLOCOS[cat].filter(([, s]) => listaRanking(box.data, s, !deTimes).length)
    const voltar = () => { setCat(cat); router.push(deTimes ? '/ranking/times' : '/ranking') }

    return (
        <div className="px-3 pt-4 pb-20" style={{ maxWidth: 760, margin: '0 auto' }}>
            <SeletorTemporada />
            <div style={{ padding: '8px 0 12px', marginBottom: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', marginBottom: 12 }}>
                    <button type="button" onClick={voltar} className="flex items-center gap-1 font-bold text-sm hover:underline" style={{ justifySelf: 'start' }} aria-label="Voltar">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>Voltar
                    </button>
                    <h2 className="text-4xl font-extrabold italic uppercase tracking-[-1px] max-sm:text-2xl">{cat}</h2><span />
                </div>
                <div className="grid grid-cols-4 gap-2 max-md:grid-cols-3 max-[480px]:grid-cols-2">
                    {pills.map(([t, s]) => (
                        <Link key={s} href={base + s} replace scroll={false}
                            className={`py-3 px-4 rounded-md text-center font-bold italic uppercase text-lg tracking-[-1px] transition-all max-sm:text-sm max-sm:px-1 ${s === slug ? 'bg-[#63E300] text-black' : 'bg-black text-white hover:bg-[#373740]'}`}>{t}</Link>
                    ))}
                </div>
            </div>
            {carregando ? <div className="text-center pt-6"><Loading /></div> : !l.length ? <p className="text-center text-sm text-gray-500 py-10">Sem dados para esta estatística.</p> : (
                <>
                    <ul className="flex flex-col" style={{ gap: 8 }}>
                        {deTimes ? <HeroTime x={l[0]} t={times[l[0].nome]} grande /> : <HeroJogador x={l[0]} t={times[l[0].time]} href={hrefJogador(l[0])} grande />}
                        {l.slice(1).map((x, i) => <Linha key={i} pos={x.pos || i + 2} t={times[x.time]} nome={x.nome} sub={deTimes ? undefined : x.time} valor={x.valor} href={deTimes ? undefined : hrefJogador(x)} larga />)}
                    </ul>
                    {!deTimes && NOTA[slug] && <p className="text-center text-xs text-gray-500 mt-4">{NOTA[slug]}</p>}
                </>
            )}
        </div>
    )
}
