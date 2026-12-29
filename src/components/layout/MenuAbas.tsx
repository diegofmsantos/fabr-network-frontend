"use client"

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useJanelaRedzone } from '@/hooks/useJanelaRedzone'

type Sub = { label: string; href: string; icone?: React.ReactNode; ativo: (p: string) => boolean }

// mesmas classes da faixa de abas do protótipo
const TAB = 'flex-auto px-3 text-center pb-2 -mb-px text-[15px] md:text-xl uppercase font-extrabold italic tracking-[-1px] border-b-2 transition-colors duration-300 '
const ON = 'text-black border-black'
const OFF = 'text-gray-400 border-transparent hover:text-black'

// rotas fixas do site; o que não for uma delas é página de time/jogador (/[time]/...)
const SECOES = ['/tabela', '/ranking', '/redzone', '/compare', '/mercado', '/noticias', '/campeoes', '/agenda', '/loja', '/scout']
const ehTime = (p: string) => p === '/' || !SECOES.some((s) => p.startsWith(s))

const svg = (d: React.ReactNode) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
const ICONES = {
    titulos: svg(<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />),
    historia: svg(<><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>),
    aoVivo: svg(<><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2" /></>),
    compactos: svg(<><rect x="2.5" y="4.5" width="19" height="15" rx="3" /><path d="m10 9 5 3-5 3z" fill="currentColor" /></>),
    mercado: svg(<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />),
    compare: svg(<><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" /><path d="M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M5 19l-2 2" /></>),
    scout: svg(<><path d="M3 3v18h18" /><path d="M8 17v-5M13 17V8M18 17v-8" /></>),
    noticias: svg(<><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" /><path d="M18 14h-8" /><path d="M15 18h-5" /><path d="M10 6h8v4h-8V6Z" /></>),
}

const Chevron = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
)

/** Aba com menu suspenso; o menu é "fixed" (fora da faixa com overflow), como no protótipo. */
function Dropdown({ label, itens, ativo }: { label: string; itens: Sub[]; ativo: boolean }) {
    const pathname = usePathname() || '/'
    const [pos, setPos] = useState<{ left: number; top: number; minWidth: number } | null>(null)
    const btn = useRef<HTMLButtonElement>(null)
    const pop = useRef<HTMLDivElement>(null)

    useEffect(() => setPos(null), [pathname])
    useEffect(() => {
        if (!pos) return
        const fora = (e: MouseEvent) => {
            const t = e.target as Node
            if (!btn.current?.contains(t) && !pop.current?.contains(t)) setPos(null)
        }
        const fechar = () => setPos(null)
        document.addEventListener('mousedown', fora)
        window.addEventListener('scroll', fechar, true)
        window.addEventListener('resize', fechar)
        return () => {
            document.removeEventListener('mousedown', fora)
            window.removeEventListener('scroll', fechar, true)
            window.removeEventListener('resize', fechar)
        }
    }, [pos])

    const abrir = () => {
        if (pos) return setPos(null)
        const r = btn.current!.getBoundingClientRect()
        setPos({ left: Math.min(r.left, window.innerWidth - 230), top: r.bottom + 8, minWidth: r.width })
    }

    return (
        <>
            <button ref={btn} type="button" aria-expanded={!!pos} onClick={abrir} className={`${TAB}inline-flex items-center justify-center gap-1 ${ativo ? ON : OFF}`}>
                {label}
                <Chevron />
            </button>
            {pos && createPortal(
                <div ref={pop} className="fixed z-[60] bg-white border border-gray-300 rounded-xl shadow-lg p-1" style={pos}>
                    {itens.map((o) => (
                        <Link
                            key={o.href}
                            href={o.href}
                            onClick={() => setPos(null)}
                            className={`flex items-center gap-3 px-5 py-3 rounded-md text-base font-extrabold italic uppercase tracking-[-1px] whitespace-nowrap transition-colors ${o.ativo(pathname) ? 'bg-[#00C700] text-black' : 'text-gray-500 hover:text-black hover:bg-gray-100'}`}
                        >
                            {o.icone}
                            {o.label}
                        </Link>
                    ))}
                </div>,
                document.body,
            )}
        </>
    )
}

/** Sub-menu segmentado com o "polegar" verde deslizando (Compare e página do jogo). */
export function SubMenu({ itens, chave }: { itens: Sub[]; chave: string }) {
    const pathname = usePathname() || '/'
    const idx = Math.max(0, itens.findIndex((s) => s.ativo(pathname)))
    // posição anterior (por seção) para animar a troca, como o SUBPREV do protótipo
    const [pos, setPos] = useState(() => SUBPREV[chave] ?? idx)
    useEffect(() => {
        const id = requestAnimationFrame(() => requestAnimationFrame(() => setPos(idx)))
        SUBPREV[chave] = idx
        return () => cancelAnimationFrame(id)
    }, [idx, chave])
    return (
        <div className="sub-seg relative mt-4 grid w-full rounded-md bg-gray-300" style={{ gridTemplateColumns: `repeat(${itens.length}, 1fr)` }}>
            <span aria-hidden className="sub-thumb absolute top-0 bottom-0 left-0 rounded-md bg-[#00C700] transition-transform duration-300 ease-out" style={{ width: `${100 / itens.length}%`, transform: `translateX(${pos * 100}%)` }} />
            {itens.map((s, k) => (
                <Link key={s.href} href={s.href} scroll={false} className={`relative z-10 py-2.5 px-0.5 text-center rounded-md whitespace-nowrap overflow-hidden text-ellipsis text-[11px] min-[400px]:text-[13px] sm:text-[15px] md:text-lg font-extrabold italic uppercase tracking-[-1px] transition-colors duration-300 ${k === idx ? 'text-black' : 'text-gray-500 hover:text-black'}`}>
                    {s.label}
                </Link>
            ))}
        </div>
    )
}
const SUBPREV: Record<string, number> = {}

const JOGO_ABAS: [string, string][] = [['Compacto', 'compacto'], ['Play-by-Play', 'play-by-play'], ['Game Stats', 'game-stats'], ['Box Score', 'box-score']]

export function MenuAbas() {
    const pathname = usePathname() || '/'
    const { tabelaUrl, ano } = useLigaAtiva()
    const { isLive } = useJanelaRedzone()
    const anoN = Number(ano)
    const antigo = anoN >= 2009 && anoN <= 2023 // 2009–2023: Rankings só com Títulos e História

    const ranking: Sub[] = [
        ...(antigo ? [] : [
            { label: 'Jogadores', href: '/ranking', icone: <span className="jicon" aria-hidden="true" />, ativo: (p: string) => p === '/ranking' || (p.startsWith('/ranking/') && !/^\/ranking\/(times|titulos|historia)/.test(p)) },
            { label: 'Times', href: '/ranking/times', icone: <span className="hicon" aria-hidden="true" />, ativo: (p: string) => p.startsWith('/ranking/times') },
        ]),
        { label: 'Títulos', href: '/ranking/titulos', icone: ICONES.titulos, ativo: (p) => p.startsWith('/ranking/titulos') },
        { label: 'História', href: '/ranking/historia', icone: ICONES.historia, ativo: (p) => p.startsWith('/ranking/historia') },
    ]
    const redzone: Sub[] = [
        ...(ano === '2026' ? [{ label: 'Ao vivo', href: '/redzone', icone: ICONES.aoVivo, ativo: (p: string) => p.startsWith('/redzone') && !p.startsWith('/redzone/compactos') }] : []),
        { label: 'Compactos', href: '/redzone/compactos', icone: ICONES.compactos, ativo: (p) => p.startsWith('/redzone/compactos') },
    ]
    const mais: Sub[] = [
        { label: 'Mercado', href: '/mercado', icone: ICONES.mercado, ativo: (p) => p.startsWith('/mercado') },
        { label: 'Compare', href: '/compare/jogadores', icone: ICONES.compare, ativo: (p) => p.startsWith('/compare') },
        { label: 'Scout', href: '/scout', icone: ICONES.scout, ativo: (p) => p.startsWith('/scout') },
        { label: 'Notícias', href: '/noticias', icone: ICONES.noticias, ativo: (p) => p.startsWith('/noticias') },
    ]
    const compare: Sub[] = [
        { label: 'Jogadores', href: '/compare/jogadores', ativo: (p) => !p.startsWith('/compare/times') },
        { label: 'Times', href: '/compare/times', ativo: (p) => p.startsWith('/compare/times') },
    ]

    // página do jogo: /tabela/<div>/<ano>/jogo/<id>[/<aba>]
    const mj = pathname.match(/^(\/tabela\/[^/]+\/[^/]+\/jogo\/[^/]+)(?:\/([^/]+))?/)
    const jogo: Sub[] | null = mj ? JOGO_ABAS.map(([l, s], i) => ({
        label: l, href: `${mj[1]}/${s}`, ativo: (p: string) => (p.match(/\/jogo\/[^/]+\/([^/]+)/)?.[1] ?? 'compacto') === s || (i === 0 && !/\/jogo\/[^/]+\/[^/]+/.test(p)),
    })) : null

    const emRanking = pathname.startsWith('/ranking')
    const emRedzone = pathname.startsWith('/redzone')
    const emMais = mais.some((m) => m.ativo(pathname))

    return (
        <div>
            <div className="flex justify-between gap-2 overflow-x-auto scrollbar-hide whitespace-nowrap border-b border-gray-300">
                <Link href="/" className={`${TAB}${ehTime(pathname) ? ON : OFF}`}>Times</Link>
                <Link href="/agenda" className={`${TAB}${pathname.startsWith('/agenda') ? ON : OFF}`}>Agenda</Link>
                <Link href={tabelaUrl} className={`${TAB}${pathname.startsWith('/tabela') ? ON : OFF}`}>Tabelas</Link>
                <Dropdown label="Rankings" itens={ranking} ativo={emRanking} />
                {isLive && !emRedzone ? (
                    <Link href="/redzone" className={`${TAB}inline-flex items-center justify-center gap-2 border-transparent animate-live-blink`}>
                        <span className="h-2.5 w-2.5 rounded-full animate-live-blink-bg" />
                        Redzone
                    </Link>
                ) : (
                    <Dropdown label="Redzone" itens={redzone} ativo={emRedzone} />
                )}
                <Link href="/loja" className={`${TAB}${pathname.startsWith('/loja') ? ON : OFF}`}>Loja</Link>
                <Dropdown label="Mais" itens={mais} ativo={emMais} />
            </div>
            {pathname.startsWith('/compare') && <SubMenu itens={compare} chave="compare" />}
            {jogo && <SubMenu itens={jogo} chave="jogo" />}
        </div>
    )
}
