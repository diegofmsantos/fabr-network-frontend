"use client"

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useFonteDados } from '@/components/r27/ranking/dados'
import { createSlug } from '@/utils/helpers/formatUrl'

const SETORES: [string, string, string][] = [['ataque', 'ATAQUE', 'Ataque'], ['defesa', 'DEFESA', 'Defesa'], ['special', 'SPECIAL', 'Special']]

const fmt = (v: number | string | null | undefined, casas = false) => {
    const n = Number(v)
    if (!n) return '-'
    return casas ? n.toFixed(2).replace('.', ',') : String(n)
}

const GENERICA = '/assets/ui/camisa-branca.webp'
const pastaTime = (s: string) => s.toLowerCase().trim().replace(/\s+/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9-]/g, '')
/** caminhos da camisa do atleta, do mais específico ao genérico: pasta do ano (2024/2025, webp) → pasta atual (2026, png) → camisa branca */
export function caminhosCamisa(time?: string | null, arquivo?: string | null, ano?: string | number | null): string[] {
    if (!time || !arquivo) return [GENERICA]
    const p = pastaTime(time), a = String(ano ?? '')
    const atual = `/assets/times/camisas/${p}/${arquivo}`
    return a && Number(a) < 2026 ? [`/assets/times/camisas/${a}/${p}/${arquivo.replace(/\.\w+$/, '.webp')}`, atual, GENERICA] : [atual, GENERICA]
}

export function Camisa({ className, style, time, arquivo, ano }: { className?: string; style?: React.CSSProperties; time?: string | null; arquivo?: string | null; ano?: string | number | null }) {
    const lista = caminhosCamisa(time, arquivo, ano)
    const chave = lista.join('|')
    const [i, setI] = useState(0)
    useEffect(() => setI(0), [chave])
    const src = lista[Math.min(i, lista.length - 1)]
    // a camisa genérica tem outra proporção; as do atleta mantêm a delas
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt="" src={src} onError={() => setI((k) => (k < lista.length - 1 ? k + 1 : k))} className={className} style={{ aspectRatio: src === GENERICA ? '400/517' : undefined, objectFit: 'contain', ...style }} />
}

const Stat = ({ l, v }: { l: string; v: string }) => (
    <div className="flex flex-col items-center"><div className="text-[10px] min-[375px]:text-xs">{l}</div><div className="text-xs min-[400px]:text-base font-bold">{v}</div></div>
)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ListaJogadores({ time, cor, setor, base }: { time: any; cor: string; setor: string; base: string }) {
    const { ano: temporada } = useFonteDados()
    const sel = SETORES.find((x) => x[0] === setor) ?? SETORES[0]
    const anoRef = Number(temporada) || new Date().getFullYear()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const lista: any[] = !time ? [] : (time.jogadores ?? [])
        .filter((j: { setor?: string }) => (j.setor ?? '').toLowerCase() === sel[2].toLowerCase())
        .sort((a: { numero?: number }, b: { numero?: number }) => (a.numero ?? 999) - (b.numero ?? 999))

    // abas de setor coladas sob a barra fixa
    const abasRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const ajusta = () => { const tb = document.getElementById('topbar'); if (abasRef.current) abasRef.current.style.top = (tb && getComputedStyle(tb).position === 'sticky' ? tb.offsetHeight : 0) + 'px' }
        ajusta(); window.addEventListener('resize', ajusta); return () => window.removeEventListener('resize', ajusta)
    }, [])

    return (
        <>
            <div ref={abasRef} className="sec-tabs sticky z-40 bg-[#ECECEC] -mx-3 px-3">
                <section className="w-full flex items-center justify-between gap-5 py-5 px-4 md:px-6">
                    {SETORES.map((x) => {
                        const on = x === sel
                        return (
                            <Link key={x[0]} scroll={false} href={`${base}?aba=jogadores&setor=${x[0]}`}
                                className={`px-1 font-extrabold italic text-xl leading-[30px] tracking-[-2px] cursor-pointer min-[375px]:text-2xl min-[425px]:text-3xl xl:text-4xl transition-all duration-500 border-b-4 ${on ? 'scale-110' : 'border-transparent scale-100 opacity-65'}`}
                                style={{ borderBottomColor: on ? cor : 'transparent', transformOrigin: 'center bottom' }}>{x[1]}</Link>
                        )
                    })}
                </section>
            </div>
            <div className="flex flex-col gap-3 pb-4">
                {lista.length ? lista.map((j) => {
                    const exp = Number(j.experiencia) ? `${Math.max(0, anoRef - Number(j.experiencia))} ANOS` : '-'
                    return (
                        <Link key={j.id} href={`/${createSlug(time.nome)}/${createSlug(j.nome)}`}
                            className="flex h-24 justify-between items-center p-2 rounded-md border text-sm bg-white min-[425px]:p-4 md:text-base md:justify-center md:h-28 xl:text-lg" style={{ color: 'inherit' }}>
                            <div className="min-w-20 md:flex-1 md:flex md:justify-center"><Camisa className="w-16 h-20 md:w-20 md:h-24 object-contain" time={time.nome} arquivo={j.camisa} ano={temporada} /></div>
                            <div className="flex flex-col gap-3 md:flex-1">
                                <div className="flex items-center gap-2">
                                    <div className="text-sm min-[375px]:text-[17px] min-[425px]:text-[20px] font-extrabold italic md:text-xl">{j.nome}</div>
                                    {j.posicao && <div className="text-base min-[375px]:text-[18px] font-extrabold italic md:text-xl">({j.posicao})</div>}
                                </div>
                                <div className="flex justify-between gap-2 min-[400px]:gap-6 md:justify-start">
                                    <Stat l="IDADE" v={fmt(j.idade)} />
                                    <Stat l="ALTURA" v={fmt(j.altura, true)} />
                                    <Stat l="PESO" v={fmt(j.peso)} />
                                    <Stat l="EXPERIÊNCIA" v={exp === '0 ANOS' ? '-' : exp} />
                                </div>
                            </div>
                        </Link>
                    )
                }) : <div className="text-center text-gray-500 py-10">Nenhum jogador encontrado.</div>}
            </div>
        </>
    )
}
