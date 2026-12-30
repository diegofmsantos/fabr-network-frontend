"use client"

/** Agenda de jogos por fim de semana (montarAgenda do protótipo, modo carrossel) */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { corConferencia, useEdicaoHistorica } from '@/utils/historico'
import { BTN_SAIBA, JogoTemporada, jogosDaEdicao, TimeJogo, ddmm, faixaFimDeSemana, sabado, semPlacar, urlJogo, useJogosTemporada } from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'

const DIA3 = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const isoLocal = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')

type Periodo = { k: number; js: JogoTemporada[]; nome: string; faixa: string; fim: string }

const Badge = ({ ok }: { ok: boolean }) => (
  <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '.3px', padding: '1px 5px', borderRadius: 3, ...(ok ? { background: '#e5e7eb', color: '#374151' } : { background: '#dcfce7', color: '#166534' }) }}>{ok ? 'ENCERRADO' : 'AGENDADO'}</span>
)
const BadgeWO = () => <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '.3px', padding: '1px 5px', borderRadius: 3, background: '#dc2626', color: '#fff' }}>W.O.</span>

const Linha = ({ t, pl, vence }: { t: TimeJogo | null; pl: number | null; vence: boolean }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {t?.logo ? <img alt="" width={20} height={20} style={{ width: 20, height: 20, objectFit: 'contain' }} src={t.logo} /> : <span style={{ width: 20, display: 'inline-block' }} />}
    <span style={{ flex: 1, fontSize: 13, fontWeight: vence ? 700 : undefined }}>{t?.nome ?? 'A definir'}</span>
    <span style={{ fontSize: 13, fontWeight: vence ? 800 : 600 }}>{semPlacar(pl)}</span>
  </div>
)

function Card({ j }: { j: JogoTemporada }) {
  const ok = j.finalizado, a = j.placarCasa ?? 0, b = j.placarVisitante ?? 0
  const confTxt = j.conf ? j.conf.replace('Conferência ', '') : j.fase
  const corC = j.conf ? corConferencia(j.conf) : '#ca8a04'
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, boxShadow: '0 1px 3px rgba(0,0,0,.08)', padding: '10px 12px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
        <span style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, fontSize: 12, fontWeight: 800, color: corC, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: corC, flex: 'none' }} />{confTxt}
        </span>
        {j.wo ? <BadgeWO /> : <Badge ok={ok} />}
      </div>
      <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 8, paddingLeft: 13 }}>{j.hora || '\u00a0'}</div>
      <Linha t={j.casa} pl={j.placarCasa} vence={ok && a > b} />
      <Linha t={j.visitante} pl={j.placarVisitante} vence={ok && b > a} />
      <div style={{ borderTop: '1px solid #f1f1f1', marginTop: 14, paddingTop: 14, textAlign: 'center', minHeight: 30 }}>
        {ok
          ? <Link className={BTN_SAIBA} href={j.link ?? urlJogo(j)}>Saiba como foi</Link>
          : <Link className={BTN_SAIBA} href={`/tabela/${j.divisao.toLowerCase()}/${j.temporada}/${j.slugEtapa}`}>Ver prévia</Link>}
      </div>
    </div>
  )
}

export function Agenda() {
  const { historico, temporada, divisao } = useLigaAtiva()
  const q = useJogosTemporada(historico ? null : temporada, divisao)
  const ed = useEdicaoHistorica(historico?.ano, historico?.slug)
  const todos = useMemo(() => (historico ? (ed.data ? jogosDaEdicao(ed.data) : undefined) : q.data), [historico, ed.data, q.data])
  const isLoading = historico ? ed.isLoading : q.isLoading
  const [sel, setSel] = useState<number | null>(null)
  const [calAberto, setCalAberto] = useState(false)
  const calRef = useRef<HTMLDivElement>(null)

  const per: Periodo[] = useMemo(() => {
    const mapa = new Map<number, JogoTemporada[]>()
    for (const j of todos ?? []) { const k = sabado(j.data); if (!mapa.has(k)) mapa.set(k, []); mapa.get(k)!.push(j) }
    return [...mapa.keys()].sort((a, b) => a - b).map((k) => {
      const js = mapa.get(k)!.sort((x, y) => x.data.getTime() - y.data.getTime() || x.hora.localeCompare(y.hora))
      const f = js[0]
      return { k, js, nome: f.fase === 'Temporada Regular' ? f.rod : f.faseCurta, faixa: faixaFimDeSemana(k), fim: isoLocal(new Date(Math.max(...js.map((j) => j.data.getTime())))) }
    })
  }, [todos])

  const hoje = isoLocal(new Date())
  const P = per.find((p) => p.k === sel) ?? per[per.findIndex((p) => p.fim >= hoje)] ?? per[per.length - 1]
  const ix = P ? per.indexOf(P) : -1

  useEffect(() => {
    if (!calAberto) return
    const fecha = () => setCalAberto(false)
    document.addEventListener('click', fecha)
    const on = calRef.current?.querySelector<HTMLElement>('[data-on="1"]')
    if (on && calRef.current) calRef.current.scrollTop = on.offsetTop - 80
    return () => document.removeEventListener('click', fecha)
  }, [calAberto])

  if (isLoading) return <div className="pt-10 text-center"><Loading /></div>
  if (!P) return <div className="px-6 py-16 text-center text-gray-600 font-medium">Nenhum jogo encontrado.</div>

  const dias: { k: string; d: Date; js: JogoTemporada[] }[] = []
  P.js.forEach((j) => { let d = dias.find((x) => x.k === j.iso); if (!d) { d = { k: j.iso, d: j.data, js: [] }; dias.push(d) } d.js.push(j) })
  const vizinhos = [per[ix - 1], P, per[ix + 1]].filter(Boolean)

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 16px 80px' }} className="max-sm:!px-3">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <div className="relative">
          <button type="button" aria-label="Escolher semana" onClick={(e) => { e.stopPropagation(); setCalAberto((v) => !v) }} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 6px', background: 'transparent' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          <div ref={calRef} onClick={(e) => e.stopPropagation()} className={`${calAberto ? '' : 'hidden'} absolute z-20 bg-white border border-gray-200 rounded-xl shadow-lg`} style={{ left: 0, top: '100%', marginTop: 6, width: 280, maxHeight: 340, overflowY: 'auto', padding: '6px 0' }}>
            {per.map((p) => (
              <button key={p.k} type="button" data-on={p.k === P.k ? '1' : '0'} onClick={() => { setSel(p.k); setCalAberto(false) }}
                style={{ textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '10px 18px', background: p.k === P.k ? '#f3f3f3' : '#fff' }}>
                <span><span style={{ display: 'block', fontWeight: 800, fontSize: 16 }}>{p.nome}</span><span style={{ display: 'block', fontSize: 12, color: '#6b7280' }}>{p.faixa}</span></span>
                {p.k === P.k && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}
              </button>
            ))}
          </div>
        </div>
        <span style={{ width: 1, height: 28, background: '#d1d5db' }} />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          {vizinhos.map((p) => {
            const on = p.k === P.k
            return (
              <button key={p.k} type="button" onClick={() => setSel(p.k)} className="max-[420px]:!px-3 max-[420px]:!text-[13px]"
                style={{ border: '1px solid #d1d5db', background: on ? '#e5e7eb' : '#fff', borderRadius: 999, padding: '8px 18px', fontSize: 14, fontWeight: on ? 800 : 600, whiteSpace: 'nowrap', cursor: 'pointer' }}>{p.nome}</button>
            )
          })}
        </div>
      </div>
      <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
        {dias.map((d) => (
          <div key={d.k}>
            <div style={{ background: '#f3f3f3', padding: '12px 16px', fontWeight: 800, fontSize: 15, textTransform: 'uppercase', letterSpacing: '.3px', borderTop: '1px solid #e5e7eb' }}>
              {DIA3[d.d.getDay()]}, {ddmm(d.d)}{d.k === hoje && <> <span style={{ color: '#166534', fontSize: 11 }}>• HOJE</span></>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(280px,100%),1fr))', gap: 16, padding: 12 }}>
              {d.js.map((j) => <Card key={j.id} j={j} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
