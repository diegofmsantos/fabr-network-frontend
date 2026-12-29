"use client"

import { useEffect, useRef } from 'react'
import { MenuAbas } from './MenuAbas'

/**
 * Barra fixa do topo com a faixa de abas do menu (como o #topbar do protótipo).
 * Publica a altura em --topbar-h para os cabeçalhos "sticky" das páginas ficarem logo abaixo dela.
 */
export function TopBar() {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const publicar = () => document.documentElement.style.setProperty('--topbar-h', `${el.offsetHeight}px`)
        publicar()
        const ro = new ResizeObserver(publicar)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    return (
        <div ref={ref} id="topbar" className="sticky top-0 z-50 bg-[#ECECEC] pt-3 pb-3 px-3 xl:pt-10">
            <MenuAbas />
        </div>
    )
}
