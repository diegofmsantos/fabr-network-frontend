"use client"

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, Lock, Shirt, Shield, ArrowLeftRight, Repeat, Newspaper, Trophy } from 'lucide-react'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { useJanelaRedzone } from '@/hooks/useJanelaRedzone'

type Sub = { label: string; href: string; icone?: React.ReactNode; ativo: (p: string) => boolean }

const TAB = 'flex-1 text-center pb-2 -mb-px text-xl uppercase font-extrabold italic tracking-[-1px] border-b-2 transition-colors duration-300 whitespace-nowrap'
const ON = 'text-black border-black'
const OFF = 'text-gray-400 border-transparent hover:text-black'

// rotas fixas do site; o que não for uma delas é página de time/jogador (/[time]/...)
const SECOES = ['/tabela', '/ranking', '/redzone', '/compare', '/mercado', '/noticias', '/campeoes']
const ehTime = (p: string) => p === '/' || !SECOES.some((s) => p.startsWith(s))

function Bloqueada({ label }: { label: string }) {
    return (
        <span aria-disabled="true" title="Em breve" className={`${TAB} text-gray-400 border-transparent cursor-not-allowed select-none`}>
            {label}
            <Lock className="ml-1 -mt-1 inline h-3.5 w-3.5" strokeWidth={2.5} />
        </span>
    )
}

function Dropdown({ label, itens, ativo }: { label: string; itens: Sub[]; ativo: boolean }) {
    const pathname = usePathname() || '/'
    const [aberto, setAberto] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => setAberto(false), [pathname])
    useEffect(() => {
        if (!aberto) return
        const fora = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAberto(false) }
        document.addEventListener('mousedown', fora)
        return () => document.removeEventListener('mousedown', fora)
    }, [aberto])

    return (
        <div ref={ref} className="relative flex flex-1">
            <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className={`${TAB} inline-flex items-center justify-center gap-1 ${ativo ? ON : OFF}`}>
                {label}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${aberto ? 'rotate-180' : ''}`} strokeWidth={2.5} />
            </button>
            {aberto && (
                <div className="absolute left-0 top-full z-50 mt-2 min-w-full rounded-xl border border-gray-300 bg-white p-1 shadow-lg">
                    {itens.map((o) => (
                        <Link
                            key={o.href}
                            href={o.href}
                            className={`flex items-center gap-3 px-5 py-3 rounded-md text-base font-extrabold italic uppercase tracking-[-1px] whitespace-nowrap transition-colors ${o.ativo(pathname) ? 'bg-[#00C700] text-black' : 'text-gray-500 hover:text-black hover:bg-gray-100'}`}
                        >
                            {o.icone}
                            {o.label}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}

/** Sub-menu segmentado (ex.: Compare → Jogadores | Times), como no protótipo. */
function SubMenu({ itens }: { itens: Sub[] }) {
    const pathname = usePathname() || '/'
    const idx = Math.max(0, itens.findIndex((s) => s.ativo(pathname)))
    return (
        <div className="relative mt-4 grid w-full rounded-md bg-gray-300" style={{ gridTemplateColumns: `repeat(${itens.length}, 1fr)` }}>
            <span aria-hidden className="absolute top-0 bottom-0 left-0 rounded-md bg-[#00C700] transition-transform duration-300 ease-out" style={{ width: `${100 / itens.length}%`, transform: `translateX(${idx * 100}%)` }} />
            {itens.map((s, k) => (
                <Link key={s.href} href={s.href} className={`relative z-10 py-2.5 text-center rounded-md text-lg font-extrabold italic uppercase tracking-[-1px] transition-colors duration-300 ${k === idx ? 'text-black' : 'text-gray-500 hover:text-black'}`}>
                    {s.label}
                </Link>
            ))}
        </div>
    )
}

export function MenuAbas() {
    const pathname = usePathname() || '/'
    const { tabelaUrl, historico } = useLigaAtiva()
    const { isLive } = useJanelaRedzone()

    const ranking: Sub[] = [
        { label: 'Jogadores', href: '/ranking', icone: <Shirt className="h-5 w-5" />, ativo: (p) => p === '/ranking' || (p.startsWith('/ranking/') && !p.startsWith('/ranking/times')) },
        { label: 'Times', href: '/ranking/times', icone: <Shield className="h-5 w-5" />, ativo: (p) => p.startsWith('/ranking/times') },
    ]
    const compare: Sub[] = [
        { label: 'Jogadores', href: '/compare', ativo: (p) => p === '/compare' || p.startsWith('/compare/jogadores') },
        { label: 'Times', href: '/compare/times', ativo: (p) => p.startsWith('/compare/times') },
    ]
    const mais: Sub[] = [
        { label: 'Compare', href: '/compare', icone: <ArrowLeftRight className="h-5 w-5" />, ativo: (p) => p.startsWith('/compare') },
        { label: 'Mercado', href: '/mercado', icone: <Repeat className="h-5 w-5" />, ativo: (p) => p.startsWith('/mercado') },
        { label: 'Notícias', href: '/noticias', icone: <Newspaper className="h-5 w-5" />, ativo: (p) => p.startsWith('/noticias') },
        { label: 'Campeões', href: '/campeoes', icone: <Trophy className="h-5 w-5" />, ativo: (p) => p.startsWith('/campeoes') },
    ]

    const emRanking = pathname.startsWith('/ranking')
    const emMais = mais.some((m) => m.ativo(pathname))

    return (
        <div>
            <nav className="flex gap-2 border-b border-gray-300">
                <Link href="/" className={`${TAB} ${ehTime(pathname) ? ON : OFF}`}>Times</Link>
                <Bloqueada label="Agenda" />
                <Link href={tabelaUrl} className={`${TAB} ${pathname.startsWith('/tabela') ? ON : OFF}`}>Tabelas</Link>
                {/* rankings só existem para as temporadas do banco (2025 e 2026) */}
                {historico ? <Bloqueada label="Rankings" /> : <Dropdown label="Rankings" itens={ranking} ativo={emRanking} />}
                <Link href="/redzone" className={`${TAB} inline-flex items-center justify-center gap-2 ${pathname.startsWith('/redzone') ? ON : isLive ? 'border-transparent animate-live-blink' : OFF}`}>
                    {isLive && <span className="h-2.5 w-2.5 rounded-full animate-live-blink-bg" />}
                    Redzone
                </Link>
                <Bloqueada label="Loja" />
                <Dropdown label="Mais" itens={mais} ativo={emMais} />
            </nav>
            {pathname.startsWith('/compare') && <SubMenu itens={compare} />}
        </div>
    )
}
