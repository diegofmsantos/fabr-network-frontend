'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { ImageService } from '@/utils/services/ImageService'
import { useTemporadaStore, type Divisao } from '@/stores/temporadaStore'
import type { Temporada } from '@/types'

interface Destaque {
    id: string
    divisao: Divisao
    temporada: Temporada
    selo: string
    titulo: string
    subtitulo: string
    times?: [string, string]
    logo?: string // imagem no lugar dos dois escudos
    href: string
    externo?: boolean // página fora do app (HTML estático em /public): abre com <a>
    cta: string
}

// Destaques fixos da home. Edite esta lista para trocar, adicionar ou remover cards.
const DESTAQUES: Destaque[] = [
    {
        id: 'all-fabr-2026',
        divisao: 'D1',
        temporada: '2026',
        selo: 'Superliga D1 2026',
        titulo: 'Seleção 2026',
        subtitulo: 'Os melhores da temporada • First e Second Team',
        logo: '/especiais/all-fabr-2026-logo.webp',
        href: '/especiais/all-fabr-2026.html',
        externo: true,
        cta: 'Ver a seleção',
    },
]

export function DestaquesHome() {
    const divisao = useTemporadaStore((s) => s.divisao)
    const temporada = useTemporadaStore((s) => s.temporada)
    const hasHydrated = useTemporadaStore((s) => s.hasHydrated)

    // Só mostra os destaques da liga selecionada (aguarda a hidratação do seletor)
    const destaques = hasHydrated ? DESTAQUES.filter((d) => d.divisao === divisao && d.temporada === temporada) : []
    if (destaques.length === 0) return null

    return (
        <div className="flex flex-col gap-4">
            {destaques.map((d) => {
                const Wrapper = d.externo ? 'a' : Link
                return (
                <Wrapper
                    key={d.id}
                    href={d.href}
                    className="group relative block overflow-hidden rounded-xl bg-gradient-to-br from-[#1a1405] via-black to-[#0c1f0c] p-[1.5px] shadow-md transition-shadow duration-300 hover:shadow-[0_0_20px_rgba(230,175,40,0.45)]"
                >
                    <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#b8860b] via-[#ffd54a] to-[#63E300] opacity-80" aria-hidden />
                    <span className="relative flex flex-col gap-3 overflow-hidden rounded-[11px] bg-black px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#ffd54a] opacity-20 blur-3xl" />

                        {d.logo ? (
                            <span className="relative flex justify-center sm:justify-start">
                                <Image src={d.logo} alt={d.titulo} width={320} height={72} className="h-auto w-full max-w-[190px] object-contain drop-shadow-[0_0_8px_rgba(255,213,74,0.35)] sm:h-14 sm:w-auto sm:max-w-none" />
                            </span>
                        ) : (
                        <span className="relative flex items-center gap-3">
                            {d.times && (
                                <span className="flex items-center gap-2">
                                    <Image src={ImageService.getTeamLogo(d.times[0])} alt={d.times[0]} width={64} height={64} className="h-16 w-16 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
                                    <span className="text-sm font-black italic text-[#ffd54a]">x</span>
                                    <Image src={ImageService.getTeamLogo(d.times[1])} alt={d.times[1]} width={64} height={64} className="h-16 w-16 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
                                </span>
                            )}
                            <span className="flex flex-col leading-none">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{d.selo}</span>
                                <span className="bg-gradient-to-r from-[#b8860b] via-[#ffd54a] to-[#fff3b0] bg-clip-text text-3xl font-black uppercase italic tracking-[-1px] text-transparent" style={{ WebkitBackgroundClip: 'text' }}>
                                    {d.titulo}
                                </span>
                                <span className="mt-1 text-xs text-gray-300">{d.subtitulo}</span>
                            </span>
                        </span>
                        )}

                        <span className={`relative flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-extrabold uppercase italic text-black transition-colors sm:self-center ${d.logo
                            ? 'self-center bg-gradient-to-r from-[#b8860b] via-[#ffd54a] to-[#f5d77a] px-4 py-1.5 sm:px-5 sm:py-2 shadow-[0_2px_10px_rgba(230,175,40,0.35)] group-hover:brightness-110'
                            : 'self-start bg-[#63E300] group-hover:bg-[#50B800]'}`}>
                            {d.cta}
                            <ChevronRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </span>
                    </span>
                </Wrapper>
                )
            })}
        </div>
    )
}
