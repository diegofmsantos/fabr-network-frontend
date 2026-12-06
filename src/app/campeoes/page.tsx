import { INDICE_HISTORICO, urlTabelaHistorica } from '@/utils/historico'
import { BlocoAno, CampeoesSuperliga, LinhaCampeao } from '@/components/Historico/CampeoesSuperliga'

export const metadata = {
    title: 'Campeões | FABR Network',
    description: 'Campeões e vices do futebol americano brasileiro, edição por edição.',
}

/** Campeões e vices: Superliga (2025 em diante, do banco) e edições históricas (2009–2024). */
export default function CampeoesPage() {
    return (
        <div className="min-h-screen bg-[#ECECEC] px-3 pb-20 pt-24 max-w-[900px] mx-auto xl:max-w-none xl:mx-0 xl:pt-6">
            <h1 className="mb-6 text-4xl font-extrabold italic uppercase tracking-[-2px]">Campeões</h1>

            <div className="flex flex-col gap-6">
                <CampeoesSuperliga />
                {INDICE_HISTORICO.map((a) => (
                    <BlocoAno key={a.ano} ano={a.ano}>
                        {a.competicoes.map((c) => (
                            <LinhaCampeao
                                key={c.slug}
                                href={urlTabelaHistorica(a.ano, c.slug)}
                                competicao={c.nome}
                                campeao={c.campeao}
                                campeaoLogo={c.campeaoLogo}
                                vice={c.vice}
                                viceLogo={c.viceLogo}
                            />
                        ))}
                    </BlocoAno>
                ))}
            </div>
        </div>
    )
}
