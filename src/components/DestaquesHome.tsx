'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { ImageService } from '@/utils/services/ImageService'

interface Destaque {
    id: string
    titulo: string
    subtitulo: string
    times: [string, string]
    href: string
    cta: string
    /** início do evento (com fuso), alvo da contagem regressiva */
    inicio: string
    /** depois deste momento o destaque some do site */
    ate: string
}

// Destaques fixos do topo do site. Edite esta lista para trocar, adicionar ou remover banners.
const DESTAQUES: Destaque[] = [
    {
        id: 'brasil-bowl-2026',
        titulo: 'Brasil Bowl',
        subtitulo: '13 de dezembro de 2026',
        times: ['Cavalaria 2 de Julho', 'Locomotiva FA'],
        href: '/tabela/d1/2026/final-nacional',
        cta: 'Ver prévia',
        inicio: '2026-12-13T15:00:00-03:00',
        ate: '2026-12-14T03:00:00-03:00',
    },
]

const pad = (n: number) => String(n).padStart(2, '0')

function Contagem({ inicio, titulo }: { inicio: string; titulo: string }) {
    const alvo = new Date(inicio).getTime()
    const [agora, setAgora] = useState<number | null>(null)

    useEffect(() => {
        setAgora(Date.now())
        const t = setInterval(() => setAgora(Date.now()), 1000)
        return () => clearInterval(t)
    }, [])

    const s = agora === null ? null : Math.max(0, Math.floor((alvo - agora) / 1000))
    if (s === 0) return null // o jogo já começou: some a contagem
    const caixas: [string, string][] = [
        [s === null ? '--' : pad(Math.floor(s / 86400)), 'dias'],
        [s === null ? '--' : pad(Math.floor((s % 86400) / 3600)), 'horas'],
        [s === null ? '--' : pad(Math.floor((s % 3600) / 60)), 'min'],
        [s === null ? '--' : pad(s % 60), 'seg'],
    ]
    return (
        <span className="relative flex items-center gap-2" aria-label={`Contagem regressiva para o ${titulo}`}>
            {caixas.map(([v, r]) => (
                <span key={r} className="flex w-14 flex-col items-center rounded-md bg-white/10 py-1.5 leading-none">
                    <span className="text-2xl font-black italic tabular-nums text-[#ffd54a]">{v}</span>
                    <span className="mt-1 text-[9px] font-bold uppercase tracking-widest text-gray-400">{r}</span>
                </span>
            ))}
        </span>
    )
}

export function DestaquesHome({ className = '' }: { className?: string }) {
    const [agora, setAgora] = useState<number | null>(null)
    useEffect(() => {
        setAgora(Date.now())
        // revê a cada minuto: o banner some no horário mesmo com a aba aberta
        const t = setInterval(() => setAgora(Date.now()), 60_000)
        return () => clearInterval(t)
    }, [])

    // antes de montar no navegador não sabemos a hora: renderiza todos para não "pular" o layout
    const destaques = DESTAQUES.filter((d) => agora === null || agora < new Date(d.ate).getTime())
    if (destaques.length === 0) return null

    return (
        <div className={`flex flex-col gap-4 ${className}`}>
            {destaques.map((d) => (
                <Link
                    key={d.id}
                    href={d.href}
                    className="group relative block overflow-hidden rounded-xl bg-gradient-to-br from-[#1a1405] via-black to-[#0c1f0c] p-[1.5px] shadow-md transition-shadow duration-300 hover:shadow-[0_0_20px_rgba(230,175,40,0.45)]"
                >
                    <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#b8860b] via-[#ffd54a] to-[#63E300] opacity-80" aria-hidden />
                    <span className="relative flex flex-col gap-3 overflow-hidden rounded-[11px] bg-black px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#ffd54a] opacity-20 blur-3xl" />

                        <span className="relative flex items-center gap-3">
                            <span className="flex items-center gap-2">
                                <Image src={ImageService.getTeamLogo(d.times[0])} alt={d.times[0]} width={64} height={64} className="h-16 w-16 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
                                <span className="text-sm font-black italic text-[#ffd54a]">x</span>
                                <Image src={ImageService.getTeamLogo(d.times[1])} alt={d.times[1]} width={64} height={64} className="h-16 w-16 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" />
                            </span>
                            <span className="flex flex-col leading-none">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{d.times[0]} x {d.times[1]}</span>
                                <span className="bg-gradient-to-r from-[#b8860b] via-[#ffd54a] to-[#fff3b0] bg-clip-text text-3xl font-black uppercase italic tracking-[-1px] text-transparent" style={{ WebkitBackgroundClip: 'text' }}>
                                    {d.titulo}
                                </span>
                                <span className="mt-1 text-xs text-gray-300">{d.subtitulo}</span>
                            </span>
                        </span>

                        <Contagem inicio={d.inicio} titulo={d.titulo} />

                        <span className="relative flex items-center gap-1 self-start rounded-lg bg-[#00C700] px-3 py-1.5 text-sm font-extrabold uppercase italic text-black transition-colors group-hover:bg-[#00A800] sm:self-center">
                            {d.cta}
                            <ChevronRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </span>
                    </span>
                </Link>
            ))}
        </div>
    )
}
