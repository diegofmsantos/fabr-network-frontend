"use client"

import { useEffect, useRef } from 'react'
import { DestaquesHome } from '@/components/DestaquesHome'
import { MenuAbas } from './MenuAbas'

/**
 * Barra fixa do topo (desktop): banner de destaque + abas do menu.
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
        <div ref={ref} className="hidden xl:block sticky top-0 z-50 bg-[#ECECEC] pt-10 pb-3 px-3">
            <DestaquesHome className="mb-4" />
            <MenuAbas />
        </div>
    )
}
