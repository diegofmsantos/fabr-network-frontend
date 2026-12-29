"use client"

/** Redzone (montarRedzone do protótipo): transmissões e compactos por fim de semana */
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from 'next/navigation'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useNoticiaRedzone } from '@/hooks/queries'
import { Loading } from '@/components/ui/Loading'
import { idYoutube, sabado, urlJogo, useJogosTemporada, useVideosTemporada, type JogoTemporada } from '@/lib/jogosTemporada'

const z = (n: number) => String(n).padStart(2, '0')
const chave = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}` }
const fdsTxt = (k: string) => {
    const [Y, M, D] = k.split('-').map(Number), s = new Date(Y, M - 1, D), u = new Date(Y, M - 1, D + 1)
    return s.getMonth() === u.getMonth() ? `${z(s.getDate())} e ${z(u.getDate())}/${z(u.getMonth() + 1)}` : `${z(s.getDate())}/${z(s.getMonth() + 1)} e ${z(u.getDate())}/${z(u.getMonth() + 1)}`
}
const quando = (j: JogoTemporada) => { const d = new Date(j.data); const m = j.hora.match(/(\d+):(\d+)/); d.setHours(m ? +m[1] : 12, m ? +m[2] : 0, 0, 0); return d.getTime() }
const PLAY = <svg viewBox="0 0 24 24" className="w-12 h-12 text-white drop-shadow" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
const CK = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
const DURACAO_JOGO = 3 * 3600e3

export function Redzone({ compactos }: { compactos?: boolean }) {
    const sp = useSearchParams()
    const { temporada, divisao, historico } = useLigaAtiva()
    const ativo = !historico && (temporada === '2025' || temporada === '2026')
    const jq = useJogosTemporada(ativo ? temporada : null, divisao)
    const vq = useVideosTemporada(ativo ? temporada : null, divisao)
    const { data: noticiaRz } = useNoticiaRedzone()
    const [cal, setCal] = useState(false)
    const calRef = useRef<HTMLDivElement>(null)
    useEffect(() => { document.title = `FABR Network - Redzone${compactos ? ' • Compactos' : ''}` }, [compactos])
    useEffect(() => {
        if (!cal) return
        const fecha = () => setCal(false)
        document.addEventListener('click', fecha); return () => document.removeEventListener('click', fecha)
    }, [cal])
    useEffect(() => {
        if (!cal || !calRef.current) return
        const on = calRef.current.querySelector<HTMLElement>('[data-on="1"]')
        if (on) calRef.current.scrollTop = on.offsetTop - 60
    }, [cal])

    const fins = useMemo(() => {
        const L = (jq.data ?? []).filter((j) => j.casa && j.visitante)
        if (!L.length) return []
        const mapa: Record<string, JogoTemporada[]> = {}
        L.forEach((j) => { (mapa[chave(sabado(j.data))] = mapa[chave(sabado(j.data))] || []).push(j) })
        return Object.keys(mapa).sort().map((k) => ({ k, jogos: mapa[k].sort((a, b) => quando(a) - quando(b)) }))
    }, [jq.data])
    const videos = vq.data ?? {}

    if (!ativo) return <Caixa><div className="py-16 text-center text-gray-500 font-semibold">As transmissões e compactos da temporada {historico?.ano ?? temporada} ainda não foram adicionados</div></Caixa>
    if (jq.isLoading) return <div className="pt-10 text-center"><Loading /></div>
    if (!fins.length) return <Caixa><div className="py-16 text-center text-gray-500 font-semibold">As transmissões e compactos da temporada {temporada} ainda não foram adicionados</div></Caixa>

    const agora = Date.now()
    const todos = fins.flatMap((f) => f.jogos)
    const prox = todos.filter((j) => quando(j) >= agora)
    const hero = prox[0] ?? todos[todos.length - 1]
    const temVideo = (j: JogoTemporada) => !!(videos[j.id]?.compacto || videos[j.id]?.videoUrl)
    const fds = sp.get('fds') ?? ''
    const todosSel = fds === 'todos'
    let idx = fins.findIndex((f) => f.k === fds)
    if (idx < 0) {
        const k0 = fins.findIndex((f) => f.jogos.includes(hero))
        idx = k0 >= 0 ? k0 : fins.length - 1
        // compactos: abre na última data com jogos finalizados
        if (compactos) { const ult = fins.map((x, i) => (x.jogos.some((j) => j.finalizado) ? i : -1)).filter((i) => i >= 0).pop(); if (ult !== undefined) idx = ult }
    }
    const f = todosSel ? { k: 'todos', jogos: todos } : fins[idx]
    const base = compactos ? '/redzone/compactos' : '/redzone'
    const href = (k: string) => `${base}?fds=${k}`
    const nomeSem = (x: { jogos: JogoTemporada[] }) => { const j = x.jogos[0]; return j.fase === 'Temporada Regular' ? j.rod : j.faseCurta || j.fase }

    const Card = ({ j, modo }: { j: JogoTemporada; modo: 'prox' | 'hl' }) => {
        const t = quando(j), v = videos[j.id]
        const vivo = modo === 'prox' && t <= agora && agora < t + DURACAO_JOGO && !j.finalizado
        const emBreve = modo === 'prox' && !vivo && t > agora
        const semTrans = false // não há como saber se houve transmissão: sem vídeo cadastrado, mostra FINALIZADO
        const finalizado = modo === 'prox' && !vivo && !emBreve && !semTrans
        const mostraPl = !emBreve && j.placarCasa != null
        const yt = modo === 'hl' ? v?.compacto : idYoutube(v?.videoUrl)
        const destino = modo === 'hl' && v?.compacto ? urlJogo(j, 'compacto') : v?.videoUrl && (vivo || finalizado) ? v.videoUrl : v?.compacto && finalizado ? urlJogo(j, 'compacto') : null
        const Logo = ({ l }: { l?: string }) => (l
            // eslint-disable-next-line @next/next/no-img-element
            ? <img alt="" className="w-20 h-20 object-contain opacity-90 max-sm:w-14 max-sm:h-14" src={l} />
            : <div className="w-20 h-20 rounded bg-white/10 max-sm:w-14 max-sm:h-14" />)
        const conteudo = (
            <>
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-gradient-to-br from-[#1b1f2a] to-[#0a0a0d] flex items-center justify-center gap-6">
                    <Logo l={j.casa?.logo} /><span className="text-white/60 font-extrabold italic text-xl">x</span><Logo l={j.visitante?.logo} />
                    {!semTrans && !emBreve && <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">{PLAY}</div>}
                    {modo === 'hl' && yt && <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" onError={(e) => e.currentTarget.remove()} />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">{PLAY}</div>
                    </>}
                    {emBreve && <span className="absolute top-2 right-2 flex items-center gap-1.5 text-[11px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full"><span className="w-2 h-2 rounded-full bg-white" />EM BREVE</span>}
                    {semTrans && <span className="absolute top-2 right-2 text-[11px] font-bold bg-gray-600 text-white px-2 py-0.5 rounded-full">SEM TRANSMISSÃO</span>}
                    {finalizado && <span className="absolute top-2 right-2 text-[11px] font-bold bg-white/15 text-white px-2 py-0.5 rounded-full">FINALIZADO</span>}
                    {vivo && <span className="absolute top-2 right-2 flex items-center gap-1.5 text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full"><span className="w-2 h-2 rounded-full bg-white animate-pulse" />AO VIVO</span>}
                </div>
                <div className="mt-2 text-black font-bold text-sm leading-tight">{j.casa?.nome} {mostraPl ? `${j.placarCasa} x ${j.placarVisitante}` : 'x'} {j.visitante?.nome}</div>
                <div className="text-xs text-gray-500">{z(j.data.getDate())}/{z(j.data.getMonth() + 1)}/{j.data.getFullYear()}{j.fase ? ' • ' + j.fase : ''}{(vivo || emBreve) && j.hora ? ' • ' + j.hora : ''}</div>
            </>
        )
        if (!destino) return <div className="group block w-full">{conteudo}</div>
        return /^https?:/.test(destino)
            ? <a href={destino} target="_blank" rel="noopener noreferrer" className="group block w-full cursor-pointer">{conteudo}</a>
            : <Link href={destino} className="group block w-full cursor-pointer">{conteudo}</Link>
    }
    const Faixa = ({ titulo, itens, vazio }: { titulo: string; itens: JogoTemporada[]; vazio: string }) => (
        <section className="mt-10 max-sm:mt-6">
            <h2 className="text-black text-xl font-extrabold italic mb-3">{titulo}</h2>
            {itens.length
                ? <div className="grid grid-cols-3 gap-4 max-md:grid-cols-2 max-[480px]:grid-cols-1">{itens.map((j) => <Card key={j.id} j={j} modo={compactos ? 'hl' : 'prox'} />)}</div>
                : <div className="text-gray-500 text-sm py-6">{vazio}</div>}
        </section>
    )
    const ix = fins.findIndex((x) => x.k === f.k)
    const viz = todosSel ? [] : [fins[ix - 1], fins[ix], fins[ix + 1]].filter(Boolean)
    const Pill = ({ k, t, on }: { k: string; t: string; on: boolean }) => (
        <Link href={href(k)} replace scroll={false} style={{ border: '1px solid #d1d5db', background: on ? '#e5e7eb' : '#fff', borderRadius: 999, padding: '8px 18px', fontSize: 14, fontWeight: on ? 800 : 600, whiteSpace: 'nowrap', color: '#000' }} className="max-sm:!px-3 max-sm:!text-[13px]">{t}</Link>
    )
    const ItemAg = ({ k, tit, sub, on }: { k: string; tit: string; sub?: string; on: boolean }) => (
        <Link href={href(k)} replace scroll={false} data-on={on ? '1' : '0'} onClick={() => setCal(false)} style={{ textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '10px 18px', background: on ? '#f3f3f3' : '#fff', color: '#000' }}>
            <span><span style={{ display: 'block', fontWeight: 800, fontSize: 16 }}>{tit}</span>{sub && <span style={{ display: 'block', fontSize: 12, color: '#6b7280' }}>{sub}</span>}</span>{on && CK}
        </Link>
    )
    const linkNoticia = !compactos && noticiaRz && agora - new Date(noticiaRz.createdAt).getTime() < 7 * 864e5
    return (
        <Caixa>
            <div className="max-sm:!flex-nowrap max-sm:!gap-2" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                <div className="relative">
                    <button type="button" onClick={(e) => { e.stopPropagation(); setCal(!cal) }} aria-label="Escolher fim de semana" aria-expanded={cal} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 6px', background: 'transparent' }}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    {cal && (
                        <div ref={calRef} onClick={(e) => e.stopPropagation()} className="absolute z-20 bg-white border border-gray-200 rounded-xl shadow-lg" style={{ left: 0, top: '100%', marginTop: 6, width: 280, maxHeight: 340, overflowY: 'auto', padding: '6px 0' }}>
                            <ItemAg k="todos" tit="Todos os jogos" on={todosSel} />
                            {fins.map((x) => <ItemAg key={x.k} k={x.k} tit={nomeSem(x)} sub={fdsTxt(x.k)} on={x.k === f.k} />)}
                        </div>
                    )}
                </div>
                <span style={{ width: 1, height: 28, background: '#d1d5db' }} />
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }} className="max-sm:!gap-2 max-sm:!flex-nowrap max-sm:overflow-x-auto max-sm:min-w-0 [scrollbar-width:none]">
                    {todosSel
                        ? <><Pill k="todos" t="Todos os jogos" on />{fins.slice(0, 2).map((x) => <Pill key={x.k} k={x.k} t={fdsTxt(x.k)} on={false} />)}</>
                        : viz.map((x) => <Pill key={x.k} k={x.k} t={fdsTxt(x.k)} on={x.k === f.k} />)}
                </div>
            </div>
            {linkNoticia && (
                <Link href={`/noticias/${noticiaRz.id}`} className="flex items-center justify-between gap-3 rounded-lg bg-black text-white px-4 py-3 mt-2 hover:bg-[#272727]">
                    <span><span className="block text-[11px] font-bold text-[#63E300] uppercase tracking-wide">Transmissões</span><span className="font-extrabold italic">{noticiaRz.titulo}</span></span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                </Link>
            )}
            {compactos
                ? <Faixa titulo="COMPACTOS" itens={f.jogos.filter((j) => j.finalizado && videos[j.id]?.compacto).sort((a, b) => quando(b) - quando(a))} vazio="Ainda não há compactos para esta data." />
                : <Faixa titulo="AO VIVO" itens={f.jogos} vazio="Nenhuma transmissão programada para este fim de semana." />}
        </Caixa>
    )
}

const Caixa = ({ children }: { children: React.ReactNode }) => (
    <div className="px-3 pt-6 pb-20 max-lg:px-0 max-lg:pt-3">
        <div className="bg-white p-4"><div className="max-w-6xl mx-auto">{children}</div></div>
    </div>
)
