import Image from 'next/image'
import { ChevronRight, Instagram } from 'lucide-react'

export const INSTAGRAM_URL = 'https://www.instagram.com/fabrnetwork/'

interface InstagramBannerProps {
    variant?: 'wide' | 'compact'
    className?: string
}

export function InstagramBanner({ variant = 'wide', className = '' }: InstagramBannerProps) {
    if (variant === 'compact') {
        return (
            <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Siga @fabrnetwork no Instagram"
                className={`group block rounded-xl bg-gradient-to-r from-[#ffb300] via-[#ff2d95] to-[#7b1fa2] p-[1.5px] transition-shadow duration-300 hover:shadow-[0_0_18px_rgba(255,45,149,0.55)] ${className}`}
            >
                <span className="relative flex items-center gap-3 overflow-hidden rounded-[10px] bg-black px-3 py-2.5">
                    <span aria-hidden className="pointer-events-none absolute -left-6 -top-8 h-20 w-20 rounded-full bg-[#ff2d95] opacity-25 blur-2xl" />

                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#ffb300] via-[#e91e63] to-[#7b1fa2] text-white shadow-[0_0_14px_rgba(233,30,99,0.7)]">
                        <Instagram size={22} />
                    </span>

                    <span className="relative flex flex-col leading-none">
                        <span className="text-[10px] font-extrabold uppercase italic tracking-wide text-gray-300">
                            Não esqueça de
                        </span>
                        <span
                            className="bg-gradient-to-r from-[#ffb300] via-[#ff2d95] to-[#c026d3] bg-clip-text text-[26px] font-black uppercase italic tracking-[-1px] text-transparent"
                            style={{ WebkitBackgroundClip: 'text' }}
                        >
                            Seguir
                        </span>
                        <span className="text-[11px] text-gray-300">@fabrnetwork</span>
                    </span>

                    <ChevronRight className="relative ml-auto h-5 w-5 text-[#63E300] transition-transform duration-300 group-hover:translate-x-1" />
                </span>
            </a>
        )
    }

    return (
        <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Siga @fabrnetwork no Instagram"
            className={`block ${className}`}
        >
            <Image
                src="/assets/banner-instagram.jpg"
                alt="Não esqueça de seguir @fabrnetwork no Instagram"
                width={1000}
                height={146}
                sizes="(max-width: 900px) 100vw, 900px"
                className="h-auto w-full rounded-lg"
            />
        </a>
    )
}
