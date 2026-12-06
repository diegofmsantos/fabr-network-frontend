/**
 * temporadaStore.ts — liga ativa do site
 *
 *  - `temporada` + `divisao`: ligas que vêm do banco (D1/D2 2026, D1 2025)
 *  - `historico`: edição histórica (2009–2024) escolhida no seletor; quando preenchido,
 *    a home e a Tabela mostram os dados estáticos de /public/data/historico.
 *    As páginas que dependem do banco continuam usando `temporada`/`divisao`.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Temporada } from '@/types'

export type Divisao = 'D1' | 'D2'

export interface Liga {
  divisao: Divisao
  temporada: Temporada
  label: string  // ex: "D1 — 2026"
}

export interface EdicaoHistorica {
  ano: string
  slug: string
}

export const LIGAS_DISPONIVEIS: Liga[] = [
  { divisao: 'D1', temporada: '2026', label: 'D1 — 2026' },
  { divisao: 'D2', temporada: '2026', label: 'D2 — 2026' },
  { divisao: 'D1', temporada: '2025', label: 'D1 — 2025' },
]

export const LIGA_PADRAO: Liga = LIGAS_DISPONIVEIS[0] // D1 2026

// Manter retrocompatibilidade: TEMPORADAS_DISPONIVEIS usado em outros componentes
export const TEMPORADAS_DISPONIVEIS: Temporada[] = ['2025', '2026']
export const TEMPORADA_PADRAO: Temporada = '2026'

interface TemporadaState {
  temporada: Temporada
  divisao: Divisao
  historico: EdicaoHistorica | null
  hasHydrated: boolean
  setTemporada: (temporada: Temporada) => void
  setDivisao: (divisao: Divisao) => void
  setLiga: (liga: Liga) => void
  setHistorico: (edicao: EdicaoHistorica) => void
  setHasHydrated: (value: boolean) => void
}

export const useTemporadaStore = create<TemporadaState>()(
  persist(
    (set) => ({
      temporada: LIGA_PADRAO.temporada,
      divisao: LIGA_PADRAO.divisao,
      historico: null,
      hasHydrated: false,

      setTemporada: (temporada) => {
        if (!TEMPORADAS_DISPONIVEIS.includes(temporada)) {
          console.warn(`Temporada inválida ignorada: ${temporada}`)
          return
        }
        set({ temporada, historico: null })
      },

      setDivisao: (divisao) => set({ divisao, historico: null }),

      setLiga: ({ temporada, divisao }) => {
        const valida = LIGAS_DISPONIVEIS.some(l => l.temporada === temporada && l.divisao === divisao)
        if (!valida) {
          console.warn(`Liga inválida: ${divisao} ${temporada}`)
          return
        }
        set({ temporada, divisao, historico: null })
      },

      // a liga do banco (temporada/divisao) fica guardada para quando o usuário voltar a 2025/2026
      setHistorico: (edicao) => set({ historico: edicao }),

      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'fabr-liga',
      partialize: (s) => ({ temporada: s.temporada, divisao: s.divisao, historico: s.historico }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)

/** Edição histórica ativa (null em 2025/2026 ou antes da hidratação). */
export function useHistoricoAtivo(): EdicaoHistorica | null {
  const historico = useTemporadaStore((s) => s.historico)
  const hasHydrated = useTemporadaStore((s) => s.hasHydrated)
  return hasHydrated ? historico : null
}
