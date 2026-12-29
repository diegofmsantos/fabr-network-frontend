"use client"

import { useEffect, useState } from 'react'

type Lang = 'pt' | 'en' | 'es'
const LANGS: { l: Lang; titulo: string }[] = [
    { l: 'pt', titulo: 'Português' },
    { l: 'en', titulo: 'English' },
    { l: 'es', titulo: 'Español' },
]

declare global {
    interface Window { fabrSetLang?: (l: Lang) => void }
}

/** Bandeiras de idioma; a tradução da interface é feita por /i18n/traducao.js (carregado no layout). */
export function BandeirasIdioma({ className = '', tamanho = 48 }: { className?: string; tamanho?: number }) {
    const [atual, setAtual] = useState<Lang>('pt')

    useEffect(() => {
        try { setAtual((localStorage.getItem('fabr-lang') as Lang) || 'pt') } catch { }
        const ouvir = (e: Event) => setAtual((e as CustomEvent<Lang>).detail)
        window.addEventListener('fabr-lang', ouvir)
        return () => window.removeEventListener('fabr-lang', ouvir)
    }, [])

    const escolher = (l: Lang) => {
        try { localStorage.setItem('fabr-lang', l) } catch { }
        document.documentElement.lang = { pt: 'pt-BR', en: 'en', es: 'es' }[l]
        window.fabrSetLang?.(l)
        window.dispatchEvent(new CustomEvent('fabr-lang', { detail: l }))
    }

    return (
        <div id="lang-flags" className={className} role="group" aria-label="Idioma">
            {LANGS.map(({ l, titulo }) => (
                <button key={l} type="button" data-lang={l} title={titulo} aria-label={titulo} onClick={() => escolher(l)} className={`lang-btn ${atual === l ? 'on' : ''}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/assets/ui/idioma-${l}.webp`} alt="" width={tamanho} height={tamanho * 0.75} style={{ display: 'block' }} />
                </button>
            ))}
        </div>
    )
}
