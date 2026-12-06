import Image from 'next/image'
import { iniciais, type EdicaoHistoricaDados } from '@/utils/historico'

/** Logo de um time numa edição histórica (iniciais quando não houver imagem). */
export function LogoHist({ nome, ed, px, className = '' }: { nome: string; ed: EdicaoHistoricaDados; px: number; className?: string }) {
    const src = ed.times[nome]?.logo
    if (!src) return (
        <span className={`inline-flex shrink-0 items-center justify-center rounded bg-gray-200 font-bold text-gray-600 ${className}`} style={{ width: px, height: px, fontSize: Math.round(px * 0.36) }}>
            {iniciais(nome)}
        </span>
    )
    return <Image src={src} alt={`Logo ${nome}`} width={px} height={px} className={`shrink-0 object-contain ${className}`} style={{ width: px, height: px }} />
}
