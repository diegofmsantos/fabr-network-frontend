import { CampeoesSuperliga } from '@/components/Historico/CampeoesSuperliga'
import { ListaCampeoes } from './ListaCampeoes'

export const metadata = {
    title: 'Campeões | FABR Network',
    description: 'Campeões e vices do futebol americano brasileiro, edição por edição.',
}

/** Campeões e vices: Superliga (2025 em diante) e edições históricas (2009–2024), tudo do banco. */
export default function CampeoesPage() {
    return (
        <div className="min-h-screen bg-[#ECECEC] px-3 pb-20 pt-24 max-w-[900px] mx-auto xl:max-w-none xl:mx-0 xl:pt-6">
            <h1 className="mb-6 text-4xl font-extrabold italic uppercase tracking-[-2px]">Campeões</h1>
            <div className="flex flex-col gap-6">
                <CampeoesSuperliga />
                <ListaCampeoes />
            </div>
        </div>
    )
}
