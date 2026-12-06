/**
 * Sidebar (desktop): logo, seletor de ano, ligas do ano e banner do Instagram.
 * A navegação entre seções fica nas abas do topo (MenuAbas).
 */
"use client"

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { ANOS_SELETOR } from '@/utils/historico'
import { InstagramBanner } from '@/components/ui/InstagramBanner'

interface SidebarProps {
    className?: string
}

function SeletorAno() {
    const { ano, escolherAno } = useLigaAtiva()
    const [aberto, setAberto] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!aberto) return
        const fora = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAberto(false) }
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
        document.addEventListener('mousedown', fora)
        document.addEventListener('keydown', esc)
        return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc) }
    }, [aberto])

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={aberto}
                onClick={() => setAberto((v) => !v)}
                className="relative flex w-full items-start justify-center rounded-md px-4 text-xl font-extrabold italic tracking-[-1px] text-gray-400 transition-colors hover:text-white"
            >
                <span>{ano}</span>
                <ChevronDown className={`absolute right-4 top-[5px] h-[18px] w-[18px] transition-transform duration-200 ${aberto ? 'rotate-180' : ''}`} strokeWidth={2.5} />
            </button>
            {aberto && (
                <div role="listbox" aria-label="Temporada" className="absolute left-0 right-0 top-full z-50 mt-2 grid grid-cols-4 gap-1 rounded-md bg-[#333333] p-2 shadow-lg">
                    {ANOS_SELETOR.map((a) => (
                        <button
                            key={a}
                            type="button"
                            role="option"
                            aria-selected={a === ano}
                            onClick={() => { escolherAno(a); setAberto(false) }}
                            className={`rounded-md py-3 text-base font-extrabold italic tracking-[-1px] transition-colors ${a === ano ? 'bg-[#00C700] text-black' : 'text-gray-400 hover:text-white'}`}
                        >
                            {a}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

export const Sidebar: React.FC<SidebarProps> = ({ className = '' }) => {
    const { ligas, ehAtiva, escolher } = useLigaAtiva()

    return (
        <aside className={`hidden xl:flex flex-col bg-black fixed top-10 rounded-lg z-40 xl:w-72 xl:left-16 xl:h-[min(800px,calc(100vh-80px))] 2xl:w-96 2xl:left-[calc(50%-728px)] 2xl:h-[calc(100vh-80px)] ${className}`}>
            <div className="flex justify-center items-center px-6 pt-11 pb-6">
                <Link href="/" className="block w-full">
                    <Image
                        src="/assets/logo-fabr-sidebar.webp"
                        alt="FABR Network"
                        width={304}
                        height={53}
                        priority
                        quality={85}
                        className="w-full h-auto"
                    />
                </Link>
            </div>

            <div className="px-6">
                <SeletorAno />
            </div>

            <div className="mx-6 my-6 border-t border-white/10" />

            <div className="flex flex-col gap-4 mb-6 px-6">
                {ligas.map((l) => (
                    <button
                        key={l.tipo === 'hist' ? `${l.ano}-${l.slug}` : `${l.divisao}-${l.temporada}`}
                        type="button"
                        onClick={() => escolher(l)}
                        className={`w-full h-12 rounded-md border border-white/50 text-white text-lg font-extrabold italic uppercase tracking-[-1px] transition-colors duration-300 hover:bg-white/10 ${ehAtiva(l) ? 'bg-white/20' : 'bg-transparent'}`}
                    >
                        {l.nome}
                    </button>
                ))}
            </div>

            <div className="mt-auto px-6 pb-6">
                <InstagramBanner variant="compact" />
            </div>
        </aside>
    )
}

export default Sidebar
