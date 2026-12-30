"use client"

/** Abas AGENDA e COMPACTOS da página do time (timeJogos do protótipo) */
import Link from 'next/link'
import { useLigaAtiva } from '@/hooks/useLigaAtiva'
import { corConferencia, useEdicaoHistorica } from '@/utils/historico'
import {
    BTN_SAIBA, JogoTemporada, TimeJogo, jogosDaEdicao, semPlacar, urlJogo, useJogosTemporada, useVideosTemporada, idYoutube,
} from '@/lib/jogosTemporada'
import { Loading } from '@/components/ui/Loading'

const DM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const dd = (d: Date) => DM[d.getDay()] + ', ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0')

const Vazio = ({ m }: { m: string }) => <div className="mt-6 bg-white rounded-lg p-8 text-center text-gray-600 font-medium">{m}</div>

function useJogosDoTime(nome: string, historico: boolean) {
    const { temporada, divisao, historico: h } = useLigaAtiva()
    const q = useJogosTemporada(historico ? null : temporada, divisao)
    const v = useVideosTemporada(historico ? null : temporada, divisao)
    const ed = useEdicaoHistorica(historico ? h?.ano : null, h?.slug)
    const base = historico ? (ed.data ? jogosDaEdicao(ed.data) : []) : (q.data ?? [])
    const todos = base.filter((j) => j.casa?.nome === nome || j.visitante?.nome === nome)
    return { todos, videos: v.data ?? {}, carregando: historico ? ed.isLoading : q.isLoading || v.isLoading }
}

const Badge = ({ ok, wo }: { ok: boolean; wo: boolean }) => wo
    ? <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '.3px', padding: '1px 5px', borderRadius: 3, background: '#dc2626', color: '#fff' }}>W.O.</span>
    : <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '.3px', padding: '1px 5px', borderRadius: 3, ...(ok ? { background: '#e5e7eb', color: '#374151' } : { background: '#dcfce7', color: '#166534' }) }}>{ok ? 'ENCERRADO' : 'AGENDADO'}</span>

const LinhaC = ({ t, pl, vence }: { t: TimeJogo | null; pl: number | null; vence: boolean }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t?.logo ? <img alt="" width={20} height={20} style={{ width: 20, height: 20, objectFit: 'contain' }} src={t.logo} /> : <span style={{ width: 20, display: 'inline-block' }} />}
        <span style={{ flex: 1, fontSize: 13, fontWeight: vence ? 700 : undefined }}>{t?.nome ?? 'A definir'}</span>
        <span style={{ fontSize: 13, fontWeight: vence ? 800 : 600 }}>{semPlacar(pl)}</span>
    </div>
)

export function CardAgenda({ j }: { j: JogoTemporada }) {
    const ok = j.finalizado, a = j.placarCasa ?? 0, b = j.placarVisitante ?? 0
    const confTxt = j.conf ? j.conf.replace('Conferência ', '') : j.fase
    const corC = j.conf ? corConferencia(j.conf) : '#ca8a04'
    return (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, boxShadow: '0 1px 3px rgba(0,0,0,.08)', padding: '10px 12px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                <span style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, fontSize: 12, fontWeight: 800, color: corC, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: corC, flex: 'none' }} />{confTxt}
                </span>
                <Badge ok={ok} wo={j.wo} />
            </div>
            <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 8, paddingLeft: 13 }}>{j.fase === 'Temporada Regular' ? j.rod : j.fase}</div>
            <LinhaC t={j.casa} pl={j.placarCasa} vence={ok && a > b} />
            <LinhaC t={j.visitante} pl={j.placarVisitante} vence={ok && b > a} />
            <div style={{ borderTop: '1px solid #f1f1f1', marginTop: 14, paddingTop: 14, textAlign: 'center', minHeight: 30 }}>
                {ok
                    ? (j.wo ? null : <Link className={BTN_SAIBA} href={j.link ?? urlJogo(j)}>Saiba como foi</Link>)
                    : <Link className={BTN_SAIBA} href={`/tabela/${j.divisao.toLowerCase()}/${j.temporada}/${j.slugEtapa}`}>Ver prévia</Link>}
            </div>
        </div>
    )
}

export function AgendaTime({ nome, historico }: { nome: string; historico: boolean }) {
    const { todos, carregando } = useJogosDoTime(nome, historico)
    if (carregando) return <div className="mt-6 text-center"><Loading /></div>
    if (!todos.length) return <Vazio m="Nenhum jogo encontrado para este time na temporada" />
    return (
        <div className="mt-6" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(280px,100%),1fr))', gap: 16 }}>
            {todos.map((j) => <CardAgenda key={j.id} j={j} />)}
        </div>
    )
}

export function CardCompacto({ j, yt }: { j: JogoTemporada; yt: string }) {
    const ctx = j.fase === 'Temporada Regular' ? j.rod : j.fase
    return (
        <Link href={urlJogo(j, 'compacto')} style={{ background: '#fff', borderRadius: 10, overflow: 'hidden', display: 'block' }}>
            <div style={{ position: 'relative', aspectRatio: '16/9', background: `#111 center/cover url(https://i.ytimg.com/vi/${yt}/hqdefault.jpg)` }}>
                <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ width: 48, height: 48, borderRadius: '50%', background: '#63E300', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="#000"><path d="M8 5v14l11-7z" /></svg>
                    </span>
                </span>
            </div>
            <div style={{ padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 2 }}>{ctx} • {dd(j.data)}</div>
                <div style={{ fontSize: 14, fontWeight: 800, fontStyle: 'italic' }}>{j.casa?.sigla} {semPlacar(j.placarCasa)} x {semPlacar(j.placarVisitante)} {j.visitante?.sigla}</div>
            </div>
        </Link>
    )
}

export function CompactosTime({ nome, historico }: { nome: string; historico: boolean }) {
    const { todos, videos, carregando } = useJogosDoTime(nome, historico)
    if (historico) return <Vazio m="Os compactos desta edição ainda não foram adicionados" />
    if (carregando) return <div className="mt-6 text-center"><Loading /></div>
    const vids = todos.map((j) => ({ j, yt: videos[j.id]?.compacto ?? idYoutube(videos[j.id]?.videoUrl) })).filter((x) => x.j.finalizado && x.yt)
    if (!vids.length) return <Vazio m="Nenhum compacto disponível para este time" />
    return (
        <div className="mt-6" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(260px,100%),1fr))', gap: 14 }}>
            {vids.map(({ j, yt }) => <CardCompacto key={j.id} j={j} yt={yt!} />)}
        </div>
    )
}
