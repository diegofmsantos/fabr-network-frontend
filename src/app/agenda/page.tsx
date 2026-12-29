import type { Metadata } from 'next'
import { Agenda } from '@/components/r27/agenda/Agenda'

export const metadata: Metadata = { title: 'FABR Network - Agenda' }

export default function Page() {
  return <Agenda />
}
