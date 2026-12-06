"use client"

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { useParams, useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Loading } from '@/components/ui/Loading'
import { LogoHist } from '@/components/Historico/LogoHist'
import { useTemporadaStore } from '@/stores/temporadaStore'
import {
    useEdicaoHistorica, urlTabelaHistorica, competicaoDoIndice, dataBR, corConferencia,
    type EdicaoHistoricaDados, type GrupoHist, type JogoHist,
} from '@/utils/historico'

const PILL: Record<number, [string, string]> = {
    0: ['Finalizado', 'bg-green-100 text-green-800'],
    1: ['W.O.', 'bg-yellow-100 text-yellow-800'],
    2: ['W.O. (não realizado)', 'bg-gray-200 text-gray-700'],
}
const curta = (c: string | null) => (c || '').replace(/^Conferência\s+/, '')
const DOURADO = 'linear-gradient(to right,#b8860b,#e0b030)'

// ---------- temporada regular ----------

function TabelaGrupo({ g, mostraGrupo, ed }: { g: GrupoHist; mostraGrupo: boolean; ed: EdicaoHistoricaDados }) {
    const cor = corConferencia(g.conferencia)
    const grid = 'grid grid-cols-[2.2rem_minmax(0,1fr)_repeat(5,2.5rem)] md:grid-cols-[2.2rem_minmax(0,1fr)_repeat(5,3rem)] items-center gap-x-1'
    return (
        <div className="w-full">
            {g.conferencia && (
                <div className="pb-3"><span className="rounded px-2 py-1 text-lg font-bold text-white" style={{ background: cor }}>{g.conferencia}</span></div>
            )}
            <div className="w-full overflow-hidden rounded-lg border bg-white p-4 shadow-sm md:p-6">
                {mostraGrupo && g.grupo && (
                    <h3 className="mb-7 flex items-center text-sm font-bold uppercase" style={{ color: g.conferencia ? cor : undefined }}>
                        <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: 'currentColor' }} />{g.grupo}
                    </h3>
                )}
                <div className={`${grid} border-b pb-4 text-black`}>
                    <div>#</div><div className="font-bold">TIME</div>
                    {['V', 'D', 'P+', 'P-', 'S'].map((t) => <div key={t} className="text-center font-bold">{t}</div>)}
                </div>
                <div className="mt-2 space-y-2">
                    {g.times.map((t, i) => (
                        <div key={t.nome} className={`${grid} border-b py-2`}>
                            <div className="text-sm text-black">{i + 1}º</div>
                            <div className="flex min-w-0 items-center gap-2">
                                <LogoHist nome={t.nome} ed={ed} px={30} />
                                <span className="truncate text-[14px] text-black md:text-[15px]">{t.nome}</span>
                            </div>
                            {[t.v, t.d, t.pf, t.pc, t.pf - t.pc].map((v, k) => <div key={k} className="text-center text-sm md:text-base">{v}</div>)}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

const segunda = (iso: string) => {
    const x = new Date(iso + 'T12:00:00Z')
    x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7))
    return x.toISOString().slice(0, 10)
}
const somar = (iso: string, n: number) => {
    const x = new Date(iso + 'T12:00:00Z')
    x.setUTCDate(x.getUTCDate() + n)
    return x.toISOString().slice(0, 10)
}
const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

function CardRodada({ j, ed, chip }: { j: JogoHist; ed: EdicaoHistoricaDados; chip: { txt: string; cor: string } | null }) {
    const [st, cls] = PILL[j.wo]
    const venc = j.wo === 1 ? (j.placarCasa > j.placarVisitante ? 'c' : 'v') : null
    const placar = j.wo === 2 ? '–' : j.wo === 1 ? 'W.O.' : `${j.placarCasa} x ${j.placarVisitante}`
    const sig = (n: string, lado: 'c' | 'v') => <span className={`text-sm font-medium ${venc && venc !== lado ? 'text-gray-500' : ''}`}>{ed.times[n]?.sigla}</span>
    return (
        <div className="flex flex-col items-center rounded-lg border bg-gray-50 p-1">
            <div className="mb-1 flex w-full items-center justify-between px-1">
                {chip ? (
                    <span className="flex items-center text-sm font-bold uppercase" style={{ color: chip.cor }}>
                        <i className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: chip.cor }} />{chip.txt}
                    </span>
                ) : <span />}
                <span className={`rounded-full px-2 py-1 text-xs font-medium ${cls}`}>{st}</span>
            </div>
            <div className="flex items-center gap-2">
                <LogoHist nome={j.casa} ed={ed} px={32} />{sig(j.casa, 'c')}
                <div className="text-sm font-bold">{placar}</div>
                {sig(j.visitante, 'v')}<LogoHist nome={j.visitante} ed={ed} px={32} />
            </div>
            <div className="mt-0.5 mb-1 text-xs text-black">{dataBR(j.data)}</div>
        </div>
    )
}

function AgendaSemanas({ ed, jogos }: { ed: EdicaoHistoricaDados; jogos: JogoHist[] }) {
    // conferência/grupo de cada time, para o selo colorido de cada jogo
    const chipDe = useMemo(() => {
        const m: Record<string, { txt: string; cor: string } | null> = {}
        ed.classificacao.forEach((g) => g.times.forEach((t) => {
            const txt = curta(g.conferencia) || g.grupo || ''
            m[t.nome] = txt ? { txt, cor: corConferencia(g.conferencia) } : null
        }))
        return m
    }, [ed])

    const semanas = useMemo(() => {
        const m: Record<string, JogoHist[]> = {}
        jogos.forEach((j) => (m[segunda(j.data)] = m[segunda(j.data)] || []).push(j))
        return Object.keys(m).sort().map((ini) => ({ ini, jogos: m[ini].sort((a, b) => a.data.localeCompare(b.data)) }))
    }, [jogos])

    const [k, setK] = useState(semanas.length - 1) // abre na última semana
    useEffect(() => setK(semanas.length - 1), [semanas])
    if (!semanas.length) return <div className="p-3 text-sm text-gray-500">Sem jogos registrados</div>
    const w = semanas[Math.min(k, semanas.length - 1)]
    const mover = (d: number) => setK((x) => (x + d + semanas.length) % semanas.length)

    return (
        <div>
            <div className="sticky top-0 z-[2] mb-2 flex items-center justify-between rounded-t-lg bg-[#0a0a0a] px-4 py-2 text-white">
                <button className="rounded p-1 transition-colors hover:bg-white/20" onClick={() => mover(-1)} aria-label="Semana anterior"><ChevronLeft className="h-5 w-5" /></button>
                <div className="text-center leading-tight">
                    <h3 className="text-lg font-bold">Semana {k + 1}</h3>
                    <div className="text-[11px] font-medium opacity-70">{ddmm(somar(w.ini, 5))} e {ddmm(somar(w.ini, 6))}</div>
                </div>
                <button className="rounded p-1 transition-colors hover:bg-white/20" onClick={() => mover(1)} aria-label="Próxima semana"><ChevronRight className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3">
                {w.jogos.map((j, i) => <CardRodada key={i} j={j} ed={ed} chip={chipDe[j.casa] ?? chipDe[j.visitante] ?? null} />)}
            </div>
        </div>
    )
}

function TemporadaRegular({ ed, jogos }: { ed: EdicaoHistoricaDados; jogos: JogoHist[] }) {
    const gruposPorConf: Record<string, number> = {}
    ed.classificacao.forEach((g) => { const c = g.conferencia || ''; gruposPorConf[c] = (gruposPorConf[c] || 0) + 1 })
    return (
        <div className="mb-24 flex flex-col gap-6 px-3 pt-6 lg:flex-row lg:items-start">
            <div className="min-w-0 space-y-10 lg:flex-[2_1_0] xl:space-y-16">
                {ed.classificacao.map((g, i) => (
                    <TabelaGrupo key={i} g={g} ed={ed} mostraGrupo={!!g.grupo && (!g.conferencia || gruposPorConf[g.conferencia] > 1)} />
                ))}
            </div>
            <div className="overflow-y-auto rounded-lg border bg-white p-3 shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-120px)] lg:min-w-[280px] lg:flex-[1_1_0] xl:top-[calc(var(--topbar-h,180px)+96px)] xl:max-h-[calc(100vh-var(--topbar-h,180px)-120px)]">
                <AgendaSemanas ed={ed} jogos={jogos} />
            </div>
        </div>
    )
}

// ---------- mata-mata ----------

function Bloco({ titulo, fundo, children }: { titulo: string; fundo: string; children: React.ReactNode }) {
    return (
        <div className="w-full overflow-hidden rounded-lg border bg-white shadow-sm">
            <div className="px-6 py-4 text-white" style={{ background: fundo }}><h2 className="text-lg font-bold">{titulo}</h2></div>
            <div className="space-y-2 p-1 min-[375px]:p-2">{children}</div>
        </div>
    )
}

function CardFase({ j, ed }: { j: JogoHist; ed: EdicaoHistoricaDados }) {
    const [st, cls] = PILL[j.wo]
    const lado = (n: string, v: number, ganhou: boolean, dir: boolean) => {
        const nome = <span className={j.wo === 1 && !ganhou ? 'text-gray-500' : ''}>{n}</span>
        const pl = <span className="text-lg font-bold md:text-2xl">{j.wo === 2 ? '–' : j.wo === 1 ? (ganhou ? 'W.O.' : '–') : v}</span>
        const logo = <LogoHist nome={n} ed={ed} px={44} />
        return <div className="flex items-center gap-2 px-2 font-medium text-black">{dir ? <>{pl}{nome}{logo}</> : <>{logo}{nome}{pl}</>}</div>
    }
    return (
        <div className="rounded-lg border p-2 hover:bg-gray-50">
            <div className="mb-1 flex justify-center"><span className={`rounded-full px-2 py-1 text-xs font-medium ${cls}`}>{st}</span></div>
            <div className="flex flex-col items-center justify-center text-[12px] sm:flex-row md:text-lg">
                {lado(j.casa, j.placarCasa, j.placarCasa > j.placarVisitante, false)}
                <span className="mx-0 text-2xl font-bold text-black">×</span>
                {lado(j.visitante, j.placarVisitante, j.placarVisitante > j.placarCasa, true)}
            </div>
            <div className="mt-1 flex justify-center"><span className="text-xs text-black">{dataBR(j.data)}</span></div>
        </div>
    )
}

function FinalUnica({ j, ed, etapaNome }: { j: JogoHist; ed: EdicaoHistoricaDados; etapaNome: string }) {
    const [st, cls] = PILL[j.wo]
    // mesmo tratamento de W.O. do CardFase
    const placarFinal = (v: number, ganhou: boolean) => (j.wo === 2 ? '–' : j.wo === 1 ? (ganhou ? 'W.O.' : '–') : v)
    const lado = (n: string, campeao: boolean, espelhado: boolean) => {
        const t = ed.times[n]
        return (
            <div className="flex flex-1 flex-col items-center py-4 text-center">
                <div className="text-4xl font-extrabold italic tracking-[-3px] text-black md:text-5xl">{t?.sigla}</div>
                {t?.capacete
                    ? <Image src={t.capacete} alt="Capacete" width={160} height={96} className={`mt-2 h-24 w-40 object-contain ${espelhado ? '-rotate-12 -scale-x-100' : 'rotate-12'}`} />
                    : <div className="mt-2 h-24" />}
                <LogoHist nome={n} ed={ed} px={60} className="mt-2" />
                <div className="mt-2 text-lg font-extrabold italic tracking-[-1px] text-black">{n}</div>
                <div className="mt-1 text-xs font-bold uppercase tracking-widest text-[#b8860b]">{campeao ? '🏆 Campeão' : ' '}</div>
            </div>
        )
    }
    return (
        <Bloco titulo={`Final ${ed.competicao}`} fundo={DOURADO}>
            <div className="p-3">
                <div className="mb-3 flex justify-center"><span className={`rounded-full px-2 py-1 text-xs font-medium ${cls}`}>{st}</span></div>
                <div className="flex items-center justify-center gap-2">
                    {lado(j.casa, j.wo !== 2 && j.placarCasa > j.placarVisitante, false)}
                    <div className="flex items-center gap-3 px-2 text-3xl md:text-4xl">
                        <span className="font-black text-black">{placarFinal(j.placarCasa, j.placarCasa > j.placarVisitante)}</span>
                        <span className="font-bold text-black">×</span>
                        <span className="font-black text-black">{placarFinal(j.placarVisitante, j.placarVisitante > j.placarCasa)}</span>
                    </div>
                    {lado(j.visitante, j.wo !== 2 && j.placarVisitante > j.placarCasa, true)}
                </div>
                <div className="mt-3 flex flex-col items-center gap-1">
                    <span className="text-xs text-black">{dataBR(j.data)}</span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{ed.competicao} • {etapaNome} {ed.ano}</span>
                </div>
            </div>
        </Bloco>
    )
}

function MataMata({ ed, nome, jogos }: { ed: EdicaoHistoricaDados; nome: string; jogos: JogoHist[] }) {
    const confDe: Record<string, string | null> = {}
    ed.classificacao.forEach((g) => g.times.forEach((t) => { confDe[t.nome] = g.conferencia }))

    let blocos: React.ReactNode
    if (/^final/i.test(nome.trim()) && !/conf/i.test(nome) && jogos.length === 1) {
        blocos = <FinalUnica j={jogos[0]} ed={ed} etapaNome={nome} />
    } else if (/nacional/i.test(nome) || /^(semifinal|final)$/i.test(nome.trim())) {
        blocos = jogos.map((j, i) => {
            const a = confDe[j.casa], b = confDe[j.visitante]
            const titulo = a && b ? (a === b ? curta(a) : `${curta(a)} x ${curta(b)}`) : nome
            return <Bloco key={i} titulo={titulo} fundo={DOURADO}><CardFase j={j} ed={ed} /></Bloco>
        })
    } else {
        const m: Record<string, JogoHist[]> = {}
        jogos.forEach((j) => { const c = confDe[j.casa] || confDe[j.visitante] || ''; (m[c] = m[c] || []).push(j) })
        blocos = Object.keys(m).map((c) => (
            <Bloco key={c} titulo={c || nome} fundo={corConferencia(c)}>
                {m[c].map((j, i) => <CardFase key={i} j={j} ed={ed} />)}
            </Bloco>
        ))
    }
    return <div className="mb-24 space-y-8 px-3 pt-6">{blocos}</div>
}

// ---------- página ----------

export default function TabelaHistoricaPage() {
    const params = useParams()
    const router = useRouter()
    const ano = params.ano as string
    const slug = params.competicao as string
    const etapaSlug = params.etapa as string
    const setHistorico = useTemporadaStore((s) => s.setHistorico)
    const { data: ed, isLoading, error } = useEdicaoHistorica(ano, slug)

    // a URL manda: deixa o seletor de liga nesta edição
    // (só edições que existem no índice: um link errado não pode virar a liga salva)
    useEffect(() => {
        if (competicaoDoIndice({ ano, slug })) setHistorico({ ano, slug })
    }, [ano, slug, setHistorico])

    useEffect(() => {
        if (ed) document.title = `FABR Network - ${ed.competicao} ${ed.ano}`
    }, [ed])

    if (isLoading) return <Loading />
    if (error || !ed) return <div className="flex min-h-screen items-center justify-center"><div className="text-red-400">Edição não encontrada.</div></div>

    const idx = Math.max(0, ed.etapas.findIndex((e) => e.slug === etapaSlug))
    const etapa = ed.etapas[idx]
    const ir = (i: number) => router.push(urlTabelaHistorica(ano, slug, ed.etapas[i].slug))
    const btn = (i: number, icone: React.ReactNode) => {
        const ok = i >= 0 && i < ed.etapas.length
        return (
            <button
                className={`rounded-md p-2 transition-colors ${ok ? 'cursor-pointer hover:bg-gray-100' : 'cursor-not-allowed opacity-50'}`}
                disabled={!ok}
                title={ok ? ed.etapas[i].nome.toUpperCase() : undefined}
                onClick={() => ok && ir(i)}
            >
                {icone}
            </button>
        )
    }

    return (
        <div className="min-h-screen bg-[#ECECEC] pt-20 xl:pt-0">
            <div className="sticky top-20 z-30 w-full border-b border-gray-300 bg-[#ECECEC] px-3 pb-4 pt-1 xl:top-[var(--topbar-h,180px)]">
                <div className="flex items-center justify-between gap-4">
                    {btn(idx - 1, <ChevronLeft className="h-5 w-5" />)}
                    <h1 className="text-center text-[19px] font-extrabold italic leading-[55px] tracking-[-2px] text-black min-[375px]:text-[22px] min-[425px]:text-[26px] md:text-3xl xl:text-4xl">
                        {idx === 0 ? <>TEMPORADA <span className="ml-2">REGULAR</span></> : etapa.nome.toUpperCase()}
                    </h1>
                    {btn(idx + 1, <ChevronRight className="h-5 w-5" />)}
                </div>
            </div>
            {idx === 0
                ? <TemporadaRegular ed={ed} jogos={etapa.jogos} />
                : <MataMata ed={ed} nome={etapa.nome} jogos={etapa.jogos} />}
        </div>
    )
}
