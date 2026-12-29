"use client"

import Image from 'next/image'
import Link from 'next/link'
import { Loading } from '@/components/ui/Loading'
import { useEdicaoHistorica } from '@/utils/historico'
import { LogoHist } from './LogoHist'
import { LogoNormalizado } from './LogoNormalizado'

export const SemCapacete = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 56" className="w-24 h-14 md:h-16 md:mt-2" aria-label="Sem capacete">
        <circle cx="48" cy="28" r="26" fill="#d1d5db" />
        <circle cx="48" cy="22" r="9" fill="#f3f4f6" />
        <path d="M28 47c3-11 11-15 20-15s17 4 20 15c-6 6-13 9-20 9s-14-3-20-9z" fill="#f3f4f6" />
    </svg>
)

/** Grade de times de uma edição histórica (2009–2024), em ordem alfabética. */
export function ListaHistorica({ ano, slug }: { ano: string; slug: string }) {
    const { data: ed, isLoading, error } = useEdicaoHistorica(ano, slug)

    if (isLoading) return <div className="text-center text-black pt-10"><Loading /></div>
    if (error || !ed) return <div className="text-center text-black pt-10">Erro ao carregar a edição {ano}.</div>

    const nomes = Object.keys(ed.times).sort((a, b) => a.localeCompare(b, 'pt-BR'))
    const comCapacete = +ano >= 2024 // a partir de 2024: sigla + capacete + logo, como a home atual

    return (
        <div className={`grid gap-3 px-3 pt-6 pb-20 bg-[#ECECEC] relative min-[400px]:gap-4 md:grid-cols-5 md:gap-5 ${comCapacete ? 'grid-cols-3 min-[400px]:grid-cols-4' : 'grid-cols-2 min-[400px]:grid-cols-3'}`}>
            {nomes.map((n) => {
                const t = ed.times[n]
                return (
                    <div key={n} className="relative border border-gray-300 rounded-lg overflow-hidden">
                        <Link className="relative z-20 block" href={`/${encodeURIComponent(n)}`}>
                            {comCapacete ? (
                                <div className="relative text-center font-extrabold italic z-10 min-[320px]:text-[30px] min-[400px]:text-[32px] md:text-[40px] xl:text-[45px]">
                                    <div className="tracking-[-3px]">{t.sigla}</div>
                                    <div className="flex flex-col -mt-4 justify-center items-center gap-2 min-h-28 p-2 min-[400px]:-mt-5">
                                        {t.capacete ? (
                                            <Image src={t.capacete} alt="Capacete" width={90} height={90} className="w-24 h-14 rotate-12 md:h-16 md:mt-2" style={{ objectFit: 'contain' }} />
                                        ) : <SemCapacete />}
                                        <LogoHist nome={n} ed={ed} px={56} />
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col justify-center items-center gap-3 p-4 text-center">
                                    {t.logo
                                        ? <LogoNormalizado src={t.logo} alt={`Logo ${n}`} style={{ width: 'min(100%, 8rem)', aspectRatio: '1', objectFit: 'contain' }} />
                                        : <LogoHist nome={n} ed={ed} px={128} />}
                                    <div className="font-bold text-gray-700 leading-tight" style={{ fontSize: 14, minHeight: 34, display: 'flex', alignItems: 'center' }}>{n}</div>
                                </div>
                            )}
                        </Link>
                    </div>
                )
            })}
        </div>
    )
}
