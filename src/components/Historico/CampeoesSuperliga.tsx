"use client"

import Image from 'next/image'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { SuperligaService } from '@/services/superliga.service'
import { ImageService } from '@/utils/services/ImageService'

export const COLUNAS = 'md:grid-cols-[1.2fr_1.5fr_1.5fr]'

export function TimeCampeao({ nome, logo, campeao }: { nome: string | null; logo?: string | null; campeao?: boolean }) {
    if (!nome) return <span className="text-gray-400">—</span>
    return (
        <span className="flex min-w-0 items-center gap-2">
            {logo
                ? <Image src={logo} alt={`Logo ${nome}`} width={36} height={36} className="h-9 w-9 shrink-0 object-contain" />
                : <span className="h-9 w-9 shrink-0" />}
            <span className={`truncate ${campeao ? 'font-extrabold text-black' : 'font-medium text-gray-600'}`}>{nome}</span>
        </span>
    )
}

export function LinhaCampeao({ href, competicao, campeao, campeaoLogo, vice, viceLogo }: {
    href: string; competicao: string; campeao: string | null; campeaoLogo?: string | null; vice: string | null; viceLogo?: string | null
}) {
    return (
        <Link href={href} className={`grid grid-cols-1 gap-2 border-b border-gray-100 px-4 py-3 last:border-b-0 hover:bg-gray-50 ${COLUNAS} md:items-center md:gap-3`}>
            <span className="font-extrabold italic uppercase tracking-[-0.5px]">{competicao}</span>
            <TimeCampeao nome={campeao} logo={campeaoLogo} campeao />
            <span className="flex items-center gap-2 md:block">
                <span className="text-xs font-bold uppercase text-gray-400 md:hidden">Vice</span>
                <TimeCampeao nome={vice} logo={viceLogo} />
            </span>
        </Link>
    )
}

export function BlocoAno({ ano, children }: { ano: string; children: React.ReactNode }) {
    return (
        <section>
            <h2 className="mb-2 text-2xl font-extrabold italic tracking-[-1px]">{ano}</h2>
            <div className="overflow-hidden rounded-lg bg-white shadow">
                <div className={`hidden gap-3 border-b border-gray-200 px-4 py-2 text-xs font-bold uppercase text-gray-500 md:grid ${COLUNAS}`}>
                    <span>Competição</span><span>🏆 Campeão</span><span>Vice</span>
                </div>
                {children}
            </div>
        </section>
    )
}

/** Campeão da Superliga (banco de dados): aparece quando a final nacional está finalizada. */
function CampeaoSuperliga({ ano }: { ano: string }) {
    // sempre a D1, independente da divisão escolhida na barra lateral
    const { data: jogos } = useQuery({
        queryKey: ['superliga', ano, 'final-nacional', 'D1'],
        queryFn: () => SuperligaService.getBracket(ano, 'D1'),
        staleTime: 1000 * 60 * 5,
    })
    const final = jogos?.find((j: any) => j.fase === 'FINAL NACIONAL')
    if (!final || final.status !== 'FINALIZADO') return null
    const casa: string | undefined = final.timeCasa?.nome
    const fora: string | undefined = final.timeVisitante?.nome
    if (!casa || !fora) return null
    // o banco nem sempre preenche o vencedor (2025 não tem); nesse caso vale o placar
    let campeao: string | null =
        final.timeVencedorId === final.timeCasa?.id ? casa :
        final.timeVencedorId === final.timeVisitante?.id ? fora : null
    if (!campeao && final.placarCasa != null && final.placarVisitante != null && final.placarCasa !== final.placarVisitante) {
        campeao = final.placarCasa > final.placarVisitante ? casa : fora
    }
    if (!campeao) return null
    const vice = campeao === casa ? fora : casa
    return (
        <BlocoAno ano={ano}>
            <LinhaCampeao
                href={`/tabela/d1/${ano}/final-nacional`}
                competicao="Superliga D1"
                campeao={campeao}
                campeaoLogo={ImageService.getTeamLogo(campeao)}
                vice={vice}
                viceLogo={vice ? ImageService.getTeamLogo(vice) : null}
            />
        </BlocoAno>
    )
}

export function CampeoesSuperliga() {
    return (
        <>
            <CampeaoSuperliga ano="2026" />
            <CampeaoSuperliga ano="2025" />
        </>
    )
}
