"use client"

import { urlTabelaHistorica, useIndiceHistorico, useTimesHistoricos } from '@/utils/historico'
import { BlocoAno, LinhaCampeao } from '@/components/Historico/CampeoesSuperliga'

/** Campeões das edições históricas (2009–2024), do banco. */
export function ListaCampeoes() {
    const { data: indice } = useIndiceHistorico()
    const { data: th } = useTimesHistoricos()
    return (
        <>
            {(indice ?? []).map((a) => (
                <BlocoAno key={a.ano} ano={a.ano}>
                    {a.competicoes.map((c) => (
                        <LinhaCampeao
                            key={c.slug}
                            href={urlTabelaHistorica(a.ano, c.slug)}
                            competicao={c.competicao}
                            campeao={c.campeao}
                            campeaoLogo={c.campeao ? th?.[c.campeao]?.logo : null}
                            vice={c.vice}
                            viceLogo={c.vice ? th?.[c.vice]?.logo : null}
                        />
                    ))}
                </BlocoAno>
            ))}
        </>
    )
}
