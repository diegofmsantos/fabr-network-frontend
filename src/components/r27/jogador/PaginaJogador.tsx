"use client"

/** Página do jogador (montarJogador do protótipo): banner do time, stats da temporada (rankings completos) e últimos jogos (box scores) */
import Link from 'next/link'
import { useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/libs/axios'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useTimes } from '@/hooks/useTimes'
import { createSlug } from '@/utils/helpers/formatUrl'
import { logoTime, urlJogo } from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'
import { Camisa } from '@/components/r27/time/ListaJogadores'
import { BLOCOS, CATS, listaRanking, useBox } from '@/components/r27/ranking/dados'
import type { Jogador, Time } from '@/types'

type LinhaLog = { id: number; data: string; casa: boolean; adversario: { nome: string; sigla: string; logo: string } | null; placarCasa: number | null; placarVisitante: number | null; vals: string[] }
type Logs = { time: string; numero: string; secoes: { sec: string; cols: string[]; linhas: LinhaLog[] }[] }

export function PaginaJogador({ timeSlug, jogadorSlug }: { timeSlug: string; jogadorSlug: string }) {
    const router = useRouter()
    const { temporada, divisao, historico } = useLigaAtiva()
    const ano = historico ? '' : temporada
    const tq = useTimes(ano || '2026', divisao)
    const time: Time | undefined = useMemo(() => (tq.data ?? []).find((t) => createSlug(t.nome ?? '') .toLowerCase() === timeSlug.toLowerCase()), [tq.data, timeSlug])
    const jog = useMemo(() => ((time?.jogadores ?? []) as unknown as Jogador[]).find((j) => createSlug(j.nome).toLowerCase() === jogadorSlug.toLowerCase()), [time, jogadorSlug])
    const nome = jog?.nome ?? ''
    const box = useBox(ano, divisao, 'inteira')
    const logs = useQuery<Logs>({
        queryKey: ['box-jogador', ano, divisao, nome, time?.nome],
        queryFn: async () => (await api.get(`/box/${ano}/jogador`, { params: { divisao, nome, time: time?.nome, numero: jog?.numero ?? '' } })).data,
        enabled: !!nome && ano === '2026',
        staleTime: 1000 * 60 * 2,
    })
    useEffect(() => { if (nome) document.title = `FABR Network - ${nome}` }, [nome])

    const sec = useMemo(() => {
        if (!box.data || !nome) return []
        return CATS.map((c) => {
            const itens: [string, string][] = []
            BLOCOS[c].forEach(([t, slug]) => {
                const x = listaRanking(box.data, slug, true).find((y) => y.nome === nome && (!time || y.time === time.nome))
                if (x) itens.push([t, x.valor])
            })
            return [c, itens] as const
        }).filter((s) => s[1].length)
    }, [box.data, nome, time])

    if (historico) return <div style={{ maxWidth: 760, margin: '0 auto', padding: '60px 12px', textAlign: 'center', color: '#6b7280' }}>As estatísticas de jogadores existem apenas a partir de 2025.<br /><Link href="/ranking" className="font-bold text-black underline">Voltar ao ranking</Link></div>
    if (tq.isLoading || box.isLoading) return <div className="pt-10 text-center"><Loading /></div>
    if (!time || !jog) return <div style={{ maxWidth: 760, margin: '0 auto', padding: '60px 12px', textAlign: 'center', color: '#6b7280' }}>Jogador não encontrado.<br /><Link href="/ranking" className="font-bold text-black underline">Voltar ao ranking</Link></div>

    const bg = time.cor || '#222'
    const lg = logoTime(time.logo)
    const voltar = () => (window.history.length > 1 ? router.back() : router.push('/ranking'))
    const compartilhar = async () => {
        const url = window.location.href
        try { if (navigator.share) await navigator.share({ title: nome, url }); else await navigator.clipboard.writeText(url) } catch { /* cancelado */ }
    }
    const Etq = ({ t }: { t: string }) => <div style={{ display: 'inline-block', background: bg, color: '#fff', fontWeight: 800, fontSize: 12, textTransform: 'uppercase', borderRadius: 6, padding: '6px 12px', margin: '26px 0 10px' }}>{t}</div>
    const circ: React.CSSProperties = { width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }
    const dd = (iso: string) => iso.slice(8, 10) + '/' + iso.slice(5, 7)

    return (
        <div className="px-3 pt-4 pb-20" style={{ maxWidth: 820, margin: '0 auto' }}>
            <div className="max-sm:!h-[300px]" style={{ background: bg, borderRadius: 16, color: '#fff', position: 'relative', overflow: 'hidden', height: 340 }}>
                <div style={{ position: 'absolute', left: 14, top: 14, zIndex: 2 }}>
                    <button type="button" onClick={voltar} aria-label="Voltar" style={{ ...circ, background: 'rgba(255,255,255,.18)' }}><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg></button>
                </div>
                <div style={{ position: 'absolute', right: 14, top: 14, zIndex: 2 }}>
                    <button type="button" onClick={compartilhar} aria-label="Compartilhar" style={circ}><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg></button>
                </div>
                <Link href={`/${createSlug(time.nome ?? '')}?aba=jogadores`} style={{ position: 'absolute', left: 0, right: 0, top: 34, textAlign: 'center', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-.2px' }}>{time.nome}</Link>
                <div className="max-sm:!left-5 max-sm:!top-[80px] max-sm:!max-w-[60%]" style={{ position: 'absolute', left: 92, top: 100, maxWidth: 480, zIndex: 1 }}>
                    <div className="max-sm:!text-[30px] max-sm:!whitespace-normal max-sm:!tracking-[-1px]" style={{ fontSize: 44, lineHeight: 1, fontWeight: 800, fontStyle: 'italic', textTransform: 'uppercase', letterSpacing: -2, whiteSpace: 'nowrap' }}>{nome}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '2px 0 0 8px' }}>
                        <span className="max-sm:!text-[26px]" style={{ fontSize: 34, lineHeight: 1.1, fontWeight: 800, fontStyle: 'italic', letterSpacing: -1, color: 'rgba(255,255,255,.72)' }}>{jog.posicao || ''}</span>
                        {jog.numero != null && <span className="max-sm:!text-[26px]" style={{ fontSize: 34, lineHeight: 1.1, fontWeight: 800, fontStyle: 'italic', letterSpacing: -1, color: 'rgba(255,255,255,.72)' }}>#{jog.numero}</span>}
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {lg && <img alt="" src={lg} className="max-sm:!w-[72px] max-sm:!h-[72px]" style={{ width: 100, height: 100, objectFit: 'contain', marginTop: -6 }} />}
                </div>
                <div className="max-sm:!right-[-24px] max-sm:!top-[96px]" style={{ position: 'absolute', right: 68, top: 66, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.3))' }}>
                    <Camisa className="max-sm:!h-[170px]" style={{ height: 240, width: 'auto', display: 'block' }} />
                </div>
            </div>

            {sec.map(([c, it]) => (
                <div key={c}>
                    <Etq t={`Stats (${c.toLowerCase()})`} />
                    <div style={{ background: '#fff', borderRadius: 10, padding: '6px 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 24 }}>
                        {it.map(([t, v]) => (
                            <div key={t} style={{ padding: '12px 0', borderBottom: '1px solid #eee' }}>
                                <div style={{ fontSize: 11, textTransform: 'uppercase', color: '#4b5563' }}>{t}</div>
                                <div className="max-sm:!text-[24px]" style={{ fontSize: 30, fontWeight: 800, fontStyle: 'italic', lineHeight: 1.2 }}>{v}</div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}

            {(logs.data?.secoes ?? []).map((s) => (
                <div key={s.sec}>
                    <Etq t={`Últimos jogos (${s.sec.toLowerCase()})`} />
                    <div style={{ background: '#fff', borderRadius: 10, padding: '6px 12px', overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'center', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>
                                    <th style={{ padding: '10px 6px', textAlign: 'left' }}>Data</th><th style={{ padding: '10px 6px', textAlign: 'left' }}>Adv.</th><th style={{ padding: '10px 6px' }}>Resultado</th>
                                    {s.cols.map((c) => <th key={c} style={{ padding: '10px 4px' }}>{c}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {s.linhas.map((l) => {
                                    const opL = logoTime(l.adversario?.logo)
                                    return (
                                        <tr key={l.id} style={{ borderBottom: '1px solid #eee' }}>
                                            <td style={{ padding: '10px 6px', fontWeight: 700, whiteSpace: 'nowrap' }}>{dd(l.data)}</td>
                                            <td style={{ padding: '10px 6px' }}>
                                                <Link href={urlJogo({ id: l.id, divisao, temporada: ano })} style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: '#000' }}>
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    {opL && <img alt="" src={opL} style={{ width: 22, height: 22, objectFit: 'contain', flex: 'none' }} />}<span className="max-sm:hidden">{l.adversario?.nome}</span><span className="sm:hidden">{l.adversario?.sigla}</span>
                                                </Link>
                                            </td>
                                            <td style={{ padding: '10px 6px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                                <span style={{ fontSize: 10, fontWeight: 700, borderRadius: 4, padding: '1px 6px', background: l.casa ? '#dbeafe' : '#ffedd5', color: l.casa ? '#1d4ed8' : '#c2410c' }}>{l.casa ? 'Casa' : 'Visitante'}</span>
                                                <div style={{ fontWeight: 800, fontSize: 13, marginTop: 2 }}>{l.placarCasa ?? ''} - {l.placarVisitante ?? ''}</div>
                                            </td>
                                            {l.vals.map((v, i) => <td key={i} style={{ padding: '10px 4px', textAlign: 'center' }}>{v}</td>)}
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            ))}
            {!sec.length && !(logs.data?.secoes ?? []).length && !logs.isLoading && <p className="text-center text-gray-500 mt-8">Sem estatísticas registradas em {ano}.</p>}
        </div>
    )
}
