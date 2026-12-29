"use client"

/**
 * Página do time (protótipo 2027, #time/<nome>[/aba[/setor]]):
 * cabeçalho na cor do time, abas BIO · JOGADORES · AGENDA · COMPACTOS.
 * Temporadas do banco (2025/2026) e edições históricas (2009–2024).
 */
import Link from 'next/link'
import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTimes } from '@/hooks/useTimes'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useEdicaoHistorica, useTimesHistoricos } from '@/utils/historico'
import { capaceteTime, logoTime } from '@/lib/jogosTemporada'
import { createSlug } from '@/utils/helpers/formatUrl'
import { Loading } from '@/components/ui/Loading'
import { AgendaTime, CompactosTime } from './JogosTime'
import { ListaJogadores } from './ListaJogadores'
import type { Time } from '@/types'

type Linha = { lab: string; val: string; ext?: string; href?: string; bandeira?: string }
type Bloco = { s: string; r: Linha[] }

const Avatar = ({ size }: { size: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 56" style={{ width: size, height: size, opacity: 0.75 }} aria-label="Sem capacete">
        <circle cx="48" cy="28" r="26" fill="#d1d5db" /><circle cx="48" cy="22" r="9" fill="#f3f4f6" />
        <path d="M28 47c3-11 11-15 20-15s17 4 20 15c-6 6-13 9-20 9s-14-3-20-9z" fill="#f3f4f6" />
    </svg>
)

/** "3 (2015, 2016 e 2022)" → ['3', '(2015, 2016 e 2022)'] */
function separarTitulo(v?: string | null): [string, string] {
    const s = String(v ?? '0').trim()
    const m = s.match(/^(\d+)\s*(\(.*\))?$/)
    return m ? [m[1], m[2] ?? ''] : [s, '']
}

function idade(fundacao?: string | null) {
    const m = String(fundacao ?? '').match(/(\d{2})\/(\d{2})\/(\d{4})/)
    if (!m) return ''
    const f = new Date(+m[3], +m[2] - 1, +m[1]), h = new Date()
    let a = h.getFullYear() - f.getFullYear()
    if (h.getMonth() < f.getMonth() || (h.getMonth() === f.getMonth() && h.getDate() < f.getDate())) a--
    return `(${a} ${a === 1 ? 'ano' : 'anos'})`
}

function blocosDoTime(t: Time | null): Bloco[] {
    if (!t) return [
        { s: 'BIO', r: ['FUNDAÇÃO', 'CIDADE', 'INSTAGRAM'].map((lab) => ({ lab, val: '' })) },
        { s: 'STAFF', r: ['PRESIDENTE', 'HEAD COACH', 'COORDENADOR OFENSIVO', 'COORDENADOR DEFENSIVO'].map((lab) => ({ lab, val: '' })) },
        { s: 'TÍTULOS', r: ['NACIONAIS', 'CONFERÊNCIAS', 'ESTADUAIS'].map((lab) => ({ lab, val: '' })) },
    ]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const x = t as any
    const tit = (Array.isArray(x.titulos) ? x.titulos[0] : x.titulos) ?? {}
    const [nN, eN] = separarTitulo(tit.nacionais), [nC, eC] = separarTitulo(tit.conferencias), [nE, eE] = separarTitulo(tit.estaduais)
    return [
        {
            s: 'BIO', r: [
                { lab: 'FUNDAÇÃO', val: x.fundacao ?? '', ext: idade(x.fundacao) },
                { lab: 'CIDADE', val: String(x.cidade ?? '').toUpperCase(), bandeira: x.bandeira_estado ? `/assets/bandeiras/${x.bandeira_estado}` : undefined },
                { lab: 'INSTAGRAM', val: String(x.instagram2 ?? '').toUpperCase(), href: x.instagram ?? undefined },
            ],
        },
        {
            s: 'STAFF', r: [
                { lab: 'PRESIDENTE', val: x.presidente ?? '' },
                { lab: 'HEAD COACH', val: x.head_coach ?? '' },
                { lab: 'COORDENADOR OFENSIVO', val: x.coord_ofen ?? '' },
                { lab: 'COORDENADOR DEFENSIVO', val: x.coord_defen ?? '' },
            ],
        },
        {
            s: 'TÍTULOS', r: [
                { lab: 'NACIONAIS', val: nN, ext: eN },
                { lab: 'CONFERÊNCIAS', val: nC, ext: eC },
                { lab: 'ESTADUAIS', val: nE, ext: eE },
            ],
        },
    ]
}

function LinhaBio({ r, last }: { r: Linha; last: boolean }) {
    let valor: React.ReactNode
    if (r.bandeira) valor = (
        <div className="flex items-center gap-3">
            <div className="text-lg font-extrabold italic">{r.val}</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="w-6 h-4"><img src={r.bandeira} alt="bandeira do estado" width={40} height={20} className="w-auto h-auto" /></div>
        </div>
    )
    else if (r.lab === 'INSTAGRAM') valor = <div className="text-lg font-extrabold italic underline text-blue-800">{r.href ? <a target="_blank" rel="noreferrer" href={r.href}>{r.val}</a> : r.val}</div>
    else if (r.lab === 'FUNDAÇÃO') valor = <div className="text-lg font-extrabold italic mb-1 flex items-center gap-1">{r.val}<div className="text-sm mt-1">{r.ext}</div></div>
    else valor = <div className={`text-lg font-extrabold italic${last ? '' : ' mb-1'}`}>{r.val}{r.ext ? <> <span className="text-sm">{r.ext}</span></> : null}</div>
    return (
        <div className={last ? '' : 'border-b border-[#D9D9D9]'}>
            <div className="text-sm">{r.lab}</div>
            {valor}
        </div>
    )
}

export function PaginaTime({ param }: { param: string }) {
    const sp = useSearchParams()
    const aba = sp.get('aba') ?? 'bio'
    const setor = sp.get('setor') ?? 'ataque'
    const { historico, temporada, divisao } = useLigaAtiva()
    const nomeUrl = decodeURIComponent(param)

    const d1 = useTimes(temporada, 'D1'), d2 = useTimes(temporada, temporada === '2026' ? 'D2' : 'D1')
    // a bio de times de outras épocas vem do time atual (nome de hoje), em qualquer temporada
    const atuais26 = useTimes('2026', 'D1'), atuais25 = useTimes('2025', 'D1')
    const ed = useEdicaoHistorica(historico?.ano, historico?.slug)
    const th = useTimesHistoricos()
    // elenco de 2024 (planilha consolidada) fica no banco como temporada 2024, divisão D1
    const t24 = useTimes(historico?.ano === '2024' ? '2024' : '', 'D1')

    const acha = (lista: Time[] | undefined, n: string) => (lista ?? []).find((t) => t.nome === n || createSlug(t.nome ?? '') === createSlug(n))

    const H = !!historico
    const timeBanco = H ? null : (divisao === 'D2' ? acha(d2.data, nomeUrl) ?? acha(d1.data, nomeUrl) : acha(d1.data, nomeUrl) ?? acha(d2.data, nomeUrl))
    // no histórico, o nome da URL é o nome da época
    const nomeHist = H && ed.data ? Object.keys(ed.data.times).find((n) => n === nomeUrl || createSlug(n) === createSlug(nomeUrl)) ?? null : null
    const canon = nomeHist ? ed.data!.times[nomeHist].canonico : null
    const bioHist = canon ? acha(atuais26.data, canon) ?? acha(atuais25.data, canon) ?? null : null

    const nome = H ? nomeHist : timeBanco?.nome ?? null
    const carregando = H ? ed.isLoading || th.isLoading || (historico!.ano === '2024' && t24.isLoading) : d1.isLoading || d2.isLoading

    useEffect(() => { if (nome) document.title = `FABR Network - ${nome}` }, [nome])

    const blocos = useMemo(() => blocosDoTime(H ? bioHist : timeBanco ?? null), [H, bioHist, timeBanco])

    if (carregando) return <div className="pt-10 text-center"><Loading /></div>
    if (!nome) return (
        <div className="px-3 pt-4 pb-20"><div className="rounded-lg border border-gray-300 bg-white px-4 py-12 text-center text-gray-400 text-sm">Time não encontrado nesta temporada</div></div>
    )

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tb = timeBanco as any
    const elenco = H ? acha(historico!.ano === '2024' ? t24.data : [], nome) ?? null : tb
    const thn = H ? th.data?.[nome] : null
    const cor: string = H ? (bioHist?.cor ?? thn?.cor ?? '#6b7280') : tb.cor
    const sigla: string = H ? ed.data!.times[nome].sigla : tb.sigla
    const capacete = H ? ed.data!.times[nome].capacete : capaceteTime(tb.capacete)
    const logo = H ? ed.data!.times[nome].logo : logoTime(tb.logo)
    const bloq = H && Number(historico!.ano) < 2024
    const tab = aba === 'agenda' || aba === 'compactos' ? aba : aba === 'jogadores' && !bloq ? 'jogadores' : 'bio'
    const base = `/${H ? encodeURIComponent(nome) : createSlug(nome)}`
    const href = (a: string) => (a === 'bio' ? base : `${base}?aba=${a}`)

    const botao = (id: string, rot: string) => (
        <Link key={id} href={href(id)} scroll={false} style={{ flex: '1 1 0', maxWidth: 160, minWidth: 0 }}
            className={`h-10 border flex flex-col justify-center items-center text-[10px] min-[480px]:text-xs sm:text-base font-bold rounded-md ${tab === id ? 'bg-white text-black' : 'bg-black/20 text-white'}`}>{rot}</Link>
    )

    return (
        <div className="px-3 pt-4 pb-20">
            <div className="relative w-full rounded-xl p-4 flex flex-col justify-center items-center" style={{ backgroundColor: cor, minHeight: capacete || !logo ? 330 : 520 }}>
                <Link href="/" className="absolute top-2 left-3 text-xs text-white py-1 px-2">
                    {sigla}
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline ml-0.5"><path d="m6 9 6 6 6-6" /></svg>
                </Link>
                <button type="button" aria-label="Compartilhar" className="absolute top-2 right-3 text-white py-1 px-2"
                    onClick={() => { if (navigator.share) navigator.share({ title: nome, url: location.href }).catch(() => { }); else navigator.clipboard?.writeText(location.href) }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" x2="12" y1="2" y2="15" /></svg>
                </button>
                <div className="flex flex-col justify-center items-center mb-4">
                    <h1 className="mt-4 text-white text-center px-6 font-extrabold italic uppercase leading-[35px] tracking-[-3px] text-4xl md:text-5xl">{nome.toUpperCase()}</h1>
                    <div className={`${capacete ? 'w-48 h-48 rotate-[15deg]' : ''} -mt-2 flex items-center justify-center`} style={capacete ? undefined : { width: 'min(340px, 80vw)', height: 'min(340px, 80vw)' }}>
                        {capacete
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={capacete} alt="capacete do time" width={192} height={192} style={{ width: 192, height: 192, objectFit: 'contain' }} />
                            : logo
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={logo} alt="logo do time" width={340} height={340} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                : <Avatar size={192} />}
                    </div>
                </div>
                <div className="mt-8 relative -top-4" style={{ display: 'flex', gap: 8, justifyContent: 'center', width: '100%', maxWidth: 700, padding: '0 4px' }}>
                    {botao('bio', 'BIO')}
                    {bloq ? (
                        <div title="Jogadores indisponível de 2009 a 2023" className="h-10 border flex justify-center items-center gap-2 text-[10px] min-[480px]:text-xs sm:text-base font-bold rounded-md bg-black/20 text-white cursor-not-allowed" style={{ opacity: 0.55, flex: '1 1 0', maxWidth: 160, minWidth: 0 }}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="hidden min-[400px]:block"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>JOGADORES
                        </div>
                    ) : botao('jogadores', 'JOGADORES')}
                    {botao('agenda', 'AGENDA')}
                    {botao('compactos', 'COMPACTOS')}
                </div>
            </div>

            {tab === 'agenda' ? <AgendaTime nome={nome} historico={H} />
                : tab === 'compactos' ? <CompactosTime nome={nome} historico={H} />
                    : tab === 'jogadores' ? <ListaJogadores time={elenco} cor={cor} setor={setor} base={base} />
                        : (
                            <div className="mt-6 flex flex-col gap-8">
                                {blocos.map((b) => (
                                    <div key={b.s}>
                                        <div className="border py-2 px-3 font-extrabold text-white text-xs w-16 flex justify-center items-center rounded-md mb-3" style={{ backgroundColor: cor, borderColor: cor }}>{b.s}</div>
                                        <div className="bg-white flex flex-col gap-4 p-4 rounded-lg">
                                            {b.r.map((r, i) => <LinhaBio key={r.lab} r={r} last={i === b.r.length - 1} />)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
        </div>
    )
}
