"use client"

/**
 * Tabela da temporada do banco (2025/2026), igual à Tabela do protótipo:
 * cabeçalho com setas entre as etapas, classificação por conferência/regional +
 * agenda unificada por semana (temporada regular) e os cards dos mata-matas.
 */
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { api } from '@/libs/axios'
import { useTemporadaStore } from '@/stores/temporadaStore'
import { corConferencia } from '@/utils/historico'
import { createSlug } from '@/utils/helpers/formatUrl'
import { BTN_SAIBA, JogoTemporada, TimeJogo, logoTime, semPlacar, urlJogo, useJogosTemporada } from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'

const ETAPAS = [
    { slug: 'temporada-regular', nome: 'TEMPORADA REGULAR' },
    { slug: 'wild-card', nome: 'WILD CARD DE CONFERÊNCIA' },
    { slug: 'semifinal-conferencia', nome: 'SEMIFINAL DE CONFERÊNCIA' },
    { slug: 'final-conferencia', nome: 'FINAL DE CONFERÊNCIA' },
    { slug: 'semifinal-nacional', nome: 'SEMIFINAL NACIONAL' },
    { slug: 'final-nacional', nome: 'BRASIL BOWL' },
]
const ORDEM_CONF = ['Sudeste', 'Sul', 'Nordeste', 'Centro-Norte', 'Norte', 'Leste', 'Oeste']
const curta = (c: string) => c.replace(/^Conferência\s+/, '')
const DOURADO = 'linear-gradient(to right,#b8860b,#e0b030)'
const SetaE = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="m15 18-6-6 6-6" /></svg>
const SetaD = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="m9 18 6-6-6-6" /></svg>

type LinhaClass = { posicao: number; time: { id: number; nome: string; sigla: string; logo: string }; vitorias: number; derrotas: number; pontosPro: number; pontosContra: number; saldo: number }
type Regional = { nome: string; times: LinhaClass[] }
type Conf = { nome: string; tipo: string; regionais: Regional[] }

function useClassificacao(temporada: string, divisao: string) {
    return useQuery<Conf[]>({
        queryKey: ['classificacao', temporada, divisao],
        queryFn: async () => {
            const r = await api.get(`/superliga/${temporada}/classificacao`, { params: { divisao } })
            const confs = Object.values(r.data as Record<string, Conf>)
            return confs.sort((a, b) => {
                const ia = ORDEM_CONF.indexOf(curta(a.nome).replace(' ', '-')), ib = ORDEM_CONF.indexOf(curta(b.nome).replace(' ', '-'))
                return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
            })
        },
        staleTime: 1000 * 60 * 2,
    })
}

// ---------- temporada regular ----------

function TabelaRegional({ conf, reg }: { conf: string; reg: Regional }) {
    const cor = corConferencia(conf)
    const G: React.CSSProperties = { display: 'grid', gridTemplateColumns: '2.2rem minmax(0,1fr) repeat(5,3rem)', alignItems: 'center', columnGap: 4 }
    return (
        <div className="w-full">
            <div className="text-white py-1 flex flex-col items-start gap-1" style={{ paddingBottom: 12 }}>
                <span className="text-lg font-bold px-2 py-1 rounded" style={{ background: cor }}>{conf}</span>
            </div>
            <div className="bg-white w-full rounded-lg shadow-sm border overflow-hidden p-6 max-w-[650px] max-sm:p-3">
                <h3 className="mb-7 flex items-center text-sm font-bold uppercase" style={{ color: cor }}>
                    <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: 'currentColor' }} />{reg.nome}
                </h3>
                <div className="pb-4 border-b text-black max-sm:!grid-cols-[1.4rem_minmax(0,1fr)_repeat(5,1.85rem)] max-sm:!gap-x-0.5" style={G}>
                    <div>#</div><div className="font-bold">TIME</div>
                    {['V', 'D', 'P+', 'P-', 'S'].map((t) => <div key={t} className="text-center font-bold">{t}</div>)}
                </div>
                <div className="space-y-2 mt-2">
                    {reg.times.map((l, i) => (
                        <div key={l.time.id} className="py-2 border-b max-sm:!grid-cols-[1.4rem_minmax(0,1fr)_repeat(5,1.85rem)] max-sm:!gap-x-0.5" style={G}>
                            <div className="text-black text-sm">{i + 1}º</div>
                            <Link href={`/${createSlug(l.time.nome)}`} className="flex items-center gap-2 min-w-0 overflow-hidden hover:underline max-sm:gap-1.5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img alt={`Logo ${l.time.nome}`} width={30} height={30} className="rounded shrink-0 max-sm:!w-5 max-sm:!h-5" style={{ width: 30, height: 30, objectFit: 'contain' }} src={logoTime(l.time.logo)} />
                                <span className="min-w-0 text-[14px] text-black md:text-[15px] leading-tight [overflow-wrap:break-word] max-sm:text-[12.5px]">{l.time.nome}</span>
                            </Link>
                            {[l.vitorias, l.derrotas, l.pontosPro, l.pontosContra, l.saldo].map((v, k) => <div key={k} className="text-center text-sm md:text-base max-sm:text-[13px]">{v}</div>)}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

const Logo32 = ({ t }: { t: TimeJogo | null }) => t?.logo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img alt={`Logo ${t.nome}`} width={32} height={32} className="rounded" style={{ width: 32, height: 32, objectFit: 'contain' }} src={t.logo} />
    : <span style={{ width: 32 }} />

function CardRodada({ j, chip }: { j: JogoTemporada; chip: { txt: string; cor: string } | null }) {
    const ok = j.finalizado
    const placar = ok ? `${semPlacar(j.placarCasa)} x ${semPlacar(j.placarVisitante)}` : 'x'
    const data = `${j.iso.slice(8, 10)}/${j.iso.slice(5, 7)}/${j.iso.slice(0, 4)}${j.hora ? ' às ' + j.hora : ''}`
    return (
        <div className="flex flex-col items-center justify-between p-1 border bg-gray-50 rounded-lg">
            <div className="flex mb-1" style={{ justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '0 4px' }}>
                {chip ? <span className="text-sm font-bold uppercase" style={{ color: chip.cor }}><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: chip.cor, marginRight: 6, verticalAlign: 'middle' }} />{chip.txt}</span> : <span />}
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${j.wo ? 'bg-red-600 text-white' : ok ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-black'}`}>{j.wo ? 'W.O.' : j.status}</span>
            </div>
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                    <Logo32 t={j.casa} /><span className="font-medium text-sm">{j.casa?.sigla}</span>
                    <div className="text-right"><div className="text-sm font-bold">{placar}</div></div>
                    <span className="font-medium text-sm">{j.visitante?.sigla}</span><Logo32 t={j.visitante} />
                </div>
            </div>
            <div className="text-xs text-black mt-0.5">{data}</div>
            <div style={{ width: '100%', borderTop: '1px solid #e5e7eb', marginTop: 10, padding: '12px 0 8px', textAlign: 'center' }}>
                <Link className={BTN_SAIBA} href={ok ? urlJogo(j) : `/tabela/${j.divisao.toLowerCase()}/${j.temporada}/temporada-regular`}>{ok ? 'Saiba como foi' : 'Ver prévia'}</Link>
            </div>
        </div>
    )
}

const segunda = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); x.setHours(0, 0, 0, 0); return x.getTime() }
const ddmm = (t: number) => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') }

function AgendaUnificada({ jogos, confDe }: { jogos: JogoTemporada[]; confDe: Record<number, string> }) {
    const semanas = useMemo(() => {
        const m = new Map<number, JogoTemporada[]>()
        jogos.forEach((j) => { const k = segunda(j.data); if (!m.has(k)) m.set(k, []); m.get(k)!.push(j) })
        return [...m.keys()].sort((a, b) => a - b).map((ini) => ({ ini, jogos: m.get(ini)!.sort((a, b) => (a.iso + a.hora).localeCompare(b.iso + b.hora)) }))
    }, [jogos])
    const [k, setK] = useState(semanas.length - 1) // abre na semana mais recente
    useEffect(() => setK(semanas.length - 1), [semanas.length])
    if (!semanas.length) return <div className="text-sm text-gray-500 p-3">Sem jogos registrados</div>
    const w = semanas[Math.max(0, Math.min(k, semanas.length - 1))]
    const mover = (d: number) => setK((x) => (x + d + semanas.length) % semanas.length)
    return (
        <>
            <div className="flex items-center justify-between mb-2 text-white px-4 py-2 rounded-t-lg" style={{ position: 'sticky', top: 0, zIndex: 2, background: '#0a0a0a' }}>
                <button className="p-1 hover:bg-white/20 rounded transition-colors" onClick={() => mover(-1)} aria-label="Semana anterior"><SetaE /></button>
                <div className="text-center leading-tight">
                    <h3 className="font-bold text-lg">Semana {k + 1}</h3>
                    <div className="text-[11px] font-medium opacity-70">{ddmm(w.ini + 5 * 864e5)} e {ddmm(w.ini + 6 * 864e5)}</div>
                </div>
                <button className="p-1 hover:bg-white/20 rounded transition-colors" onClick={() => mover(1)} aria-label="Próxima semana"><SetaD /></button>
            </div>
            <div className="space-y-3">
                {w.jogos.map((j) => {
                    const c = (j.casa && confDe[j.casa.id]) || (j.visitante && confDe[j.visitante.id]) || ''
                    return <CardRodada key={j.id} j={j} chip={c ? { txt: curta(c), cor: corConferencia(c) } : null} />
                })}
            </div>
        </>
    )
}

// ---------- mata-matas ----------

function Bloco({ titulo, fundo, children }: { titulo: string; fundo: string; children: React.ReactNode }) {
    return (
        <div className="bg-white rounded-lg shadow-sm border w-full overflow-hidden">
            <div className="text-white px-6 py-4" style={{ background: fundo }}><h2 className="text-lg font-bold">{titulo}</h2></div>
            <div className="p-1 space-y-2 min-[375px]:p-2">{children}</div>
        </div>
    )
}

function CardFase({ j }: { j: JogoTemporada }) {
    const ok = j.finalizado
    const lg = (t: TimeJogo | null, cls: string) => t?.logo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img alt={`Logo ${t.nome}`} width={44} height={44} className={`rounded ${cls}`} style={{ width: 44, height: 44, objectFit: 'contain' }} src={t.logo} />
        : null
    const nome = (t: TimeJogo | null) => <span>{t?.nome ?? 'A definir'}</span>
    const info = [j.iso.slice(8, 10) + '/' + j.iso.slice(5, 7) + '/' + j.iso.slice(0, 4) + (j.hora ? ' • ' + j.hora : ''), j.local].filter(Boolean).join(' • ')
    return (
        <div className="border rounded-lg p-2 hover:bg-gray-50">
            <div className="flex justify-center mb-1">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${j.wo ? 'bg-red-600 text-white' : ok ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-black'}`}>{j.wo ? 'W.O.' : j.status}</span>
            </div>
            <div className="flex items-center justify-center">
                <div className="flex items-center gap-1 text-[12px] md:text-lg">
                    <div className="flex flex-col px-2 py-0 rounded-lg font-medium text-black text-center min-w-[100px] lg:flex-row">
                        <div className="flex flex-col items-center justify-center mb-1 lg:flex-row">
                            <div className="flex flex-col-reverse items-center justify-center lg:flex-row-reverse">{nome(j.casa)}{lg(j.casa, 'lg:mr-2')}</div>
                            <div className="text-lg font-bold mt-0 md:text-2xl lg:ml-2">{semPlacar(j.placarCasa)}</div>
                        </div>
                    </div>
                    <span className="text-black text-2xl font-bold mx-0">×</span>
                    <div className="flex-col px-2 py-0 rounded-lg font-medium text-black text-center min-w-[100px] lg:flex-row">
                        <div className="flex flex-col items-center justify-center mb-1 lg:flex-row-reverse">
                            <div className="flex flex-col-reverse items-center justify-center lg:flex-row">{nome(j.visitante)}{lg(j.visitante, 'lg:ml-2')}</div>
                            <div className="text-lg font-bold mt-0 md:text-2xl lg:mr-2">{semPlacar(j.placarVisitante)}</div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex flex-col items-center justify-center gap-1 mt-1">
                <span className="text-xs text-black text-center">{info}</span>
                {ok ? (j.wo ? null : <Link className={BTN_SAIBA} href={urlJogo(j)}>Saiba como foi</Link>)
                    : <Link className={BTN_SAIBA} href={`/tabela/${j.divisao.toLowerCase()}/${j.temporada}/final-nacional`}>Ver prévia</Link>}
            </div>
        </div>
    )
}

function FinalNacional({ j, cores }: { j: JogoTemporada; cores: Record<number, string> }) {
    const ok = j.finalizado, a = j.placarCasa ?? 0, b = j.placarVisitante ?? 0
    const campeao = ok ? (a > b ? j.casa : b > a ? j.visitante : null) : null
    const lado = (t: TimeJogo | null) => (
        <div className="relative flex-1 flex flex-col items-center text-center min-w-0">
            <div className="absolute inset-0 rounded-lg opacity-10" style={{ backgroundColor: (t && cores[t.id]) || t?.cor }} />
            <div className="relative z-10 flex flex-col items-center justify-center h-full py-4 px-1">
                <div className="text-5xl font-extrabold italic tracking-[-3px] text-black max-sm:text-3xl">{t?.sigla ?? '–'}</div>
                {t?.logo
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img alt={`Logo ${t.nome}`} width={120} height={120} className="mt-3 max-sm:!w-16 max-sm:!h-16" style={{ width: 120, height: 120, objectFit: 'contain' }} src={t.logo} />
                    : <div className="mt-3 rounded-full bg-gray-200" style={{ width: 120, height: 120 }} />}
                <div className="mt-2 text-lg font-extrabold italic tracking-[-1px] text-black max-sm:text-sm max-sm:tracking-normal leading-tight">{t?.nome ?? 'A definir'}</div>
            </div>
        </div>
    )
    const info = [j.iso.slice(8, 10) + '/' + j.iso.slice(5, 7) + '/' + j.iso.slice(0, 4), j.hora, j.local].filter(Boolean).join(' • ')
    return (
        <Bloco titulo={`Final Superliga ${j.divisao}`} fundo={DOURADO}>
            <div className="p-3 max-sm:p-1">
                <div className="flex justify-center mb-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${ok ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-black'}`}>{j.status}</span></div>
                <div className="flex items-stretch justify-center gap-2">
                    {lado(j.casa)}
                    <div className="flex items-center self-center gap-3 px-2 max-sm:gap-1 max-sm:px-0">
                        <span className="text-black text-4xl font-black max-sm:text-2xl">{semPlacar(j.placarCasa)}</span>
                        <span className="text-black text-4xl font-bold max-sm:text-2xl">×</span>
                        <span className="text-black text-4xl font-black max-sm:text-2xl">{semPlacar(j.placarVisitante)}</span>
                    </div>
                    {lado(j.visitante)}
                </div>
                {campeao && (
                    <div className="flex justify-center mt-2">
                        <span style={{ background: 'linear-gradient(90deg,#b8860b,#e0b030)', color: '#fff', fontWeight: 900, fontStyle: 'italic', textTransform: 'uppercase', fontSize: 12, letterSpacing: '.5px', padding: '4px 12px', borderRadius: 999 }}>🏆 Campeão: {campeao.nome}</span>
                    </div>
                )}
                <div className="flex flex-col items-center gap-1 mt-3">
                    <span className="text-xs text-black text-center">{info}</span>
                    <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold text-center">Superliga {j.divisao} • Final Nacional {j.temporada}</span>
                </div>
                {ok && <div className="flex justify-center mt-3"><Link className={BTN_SAIBA} href={urlJogo(j)}>Saiba como foi</Link></div>}
            </div>
        </Bloco>
    )
}

// ---------- página ----------

export function TabelaTemporada({ divisao: divUrl, temporada, etapa }: { divisao: string; temporada: string; etapa: string }) {
    const router = useRouter()
    const divisao = divUrl.toUpperCase()
    const setLiga = useTemporadaStore((s) => s.setLiga)
    const hasHydrated = useTemporadaStore((s) => s.hasHydrated)
    const jq = useJogosTemporada(temporada, divisao)
    const cq = useClassificacao(temporada, divisao)

    // a URL manda: deixa o seletor de liga nesta temporada/divisão
    useEffect(() => {
        if (hasHydrated && (temporada === '2025' || temporada === '2026') && (divisao === 'D1' || divisao === 'D2'))
            setLiga({ divisao: divisao as 'D1' | 'D2', temporada, label: `${divisao} — ${temporada}` })
    }, [hasHydrated, divisao, temporada, setLiga])

    const confDe = useMemo(() => {
        const m: Record<number, string> = {}
        cq.data?.forEach((c) => c.regionais.forEach((r) => r.times.forEach((l) => { m[l.time.id] = c.nome })))
        return m
    }, [cq.data])

    const jogos = jq.data ?? []
    // D1 mostra todas as etapas; D2 só as que existem no banco
    const etapas = divisao === 'D1' ? ETAPAS : ETAPAS.filter((e) => e.slug === 'temporada-regular' || jogos.some((j) => j.slugEtapa === e.slug))
    const idx = Math.max(0, etapas.findIndex((e) => e.slug === etapa))
    const E = etapas[idx]

    useEffect(() => { document.title = `FABR Network - Tabela ${divisao} ${temporada}` }, [divisao, temporada])

    const base = `/tabela/${divUrl.toLowerCase()}/${temporada}`
    const btn = (i: number, ico: React.ReactNode) => {
        const ok = i >= 0 && i < etapas.length
        return (
            <button className={`p-2 rounded-md transition-colors ${ok ? 'hover:bg-gray-100 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`} disabled={!ok}
                title={ok ? (i === 0 ? 'Primeira página' : etapas[i].nome) : undefined} onClick={() => ok && router.push(`${base}/${etapas[i].slug}`)}>{ico}</button>
        )
    }
    const nomeEtapa = E.slug === 'final-nacional' ? `BRASIL BOWL ${temporada}` : E.nome

    let corpo: React.ReactNode
    if (jq.isLoading || cq.isLoading) corpo = <div className="pt-10 text-center"><Loading /></div>
    else if (E.slug === 'temporada-regular') {
        const regulares = jogos.filter((j) => j.slugEtapa === 'temporada-regular')
        corpo = (
            <div className="mb-24 pt-6 px-3 flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-4">
                <div className="space-y-8 min-w-0 lg:flex-[2_1_0]" style={{ maxWidth: '44rem' }}>
                    {(cq.data ?? []).flatMap((c) => c.regionais.map((r) => <TabelaRegional key={c.nome + r.nome} conf={c.nome} reg={r} />))}
                </div>
                <div className="bg-white rounded-lg p-3 border shadow-sm overflow-y-auto lg:flex-[1_1_0] lg:min-w-[280px] lg:sticky lg:top-[calc(var(--topbar-h,80px)+16px)] lg:max-h-[calc(100vh-var(--topbar-h,80px)-32px)] lg:mt-[52px] max-lg:order-first">
                    <AgendaUnificada jogos={regulares} confDe={confDe} />
                </div>
            </div>
        )
    } else {
        const daEtapa = jogos.filter((j) => j.slugEtapa === E.slug)
        let blocos: React.ReactNode
        if (!daEtapa.length) blocos = <div className="bg-white rounded-lg border p-10 text-center text-gray-500 font-medium">Os jogos desta etapa ainda não foram definidos</div>
        else if (E.slug === 'final-nacional') blocos = daEtapa.map((j) => <FinalNacional key={j.id} j={j} cores={{}} />)
        else if (E.slug === 'semifinal-nacional') blocos = daEtapa.map((j) => {
            const a = j.casa && confDe[j.casa.id], b = j.visitante && confDe[j.visitante.id]
            return <Bloco key={j.id} titulo={a && b ? `${curta(a)} x ${curta(b)}` : 'Semifinal Nacional'} fundo={DOURADO}><CardFase j={j} /></Bloco>
        })
        else {
            const m = new Map<string, JogoTemporada[]>()
            daEtapa.forEach((j) => { const c = j.conf || (j.casa && confDe[j.casa.id]) || ''; if (!m.has(c)) m.set(c, []); m.get(c)!.push(j) })
            const ordem = [...m.keys()].sort((a, b) => (ORDEM_CONF.indexOf(curta(a)) + 99) % 99 - (ORDEM_CONF.indexOf(curta(b)) + 99) % 99)
            blocos = ordem.map((c) => <Bloco key={c} titulo={c || E.nome} fundo={corConferencia(c)}>{m.get(c)!.map((j) => <CardFase key={j.id} j={j} />)}</Bloco>)
        }
        corpo = <div className="mb-24 pt-6 px-3 space-y-8">{blocos}</div>
    }

    return (
        <div className="min-h-screen">
            <div className="w-full border-gray-300 bg-[#ECECEC] border-b px-3 pt-1 pb-4">
                <div className="flex items-center justify-between gap-4">
                    {btn(idx - 1, <SetaE />)}
                    <h1 className="text-center text-[19px] font-extrabold italic leading-[55px] tracking-[-2px] text-black min-[375px]:text-[22px] min-[425px]:text-[26px]">
                        {idx === 0 ? <>TEMPORADA <span className="ml-2">REGULAR</span></> : nomeEtapa}
                    </h1>
                    {btn(idx + 1, <SetaD />)}
                </div>
            </div>
            {corpo}
        </div>
    )
}
