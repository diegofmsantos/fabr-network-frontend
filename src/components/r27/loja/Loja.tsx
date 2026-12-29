"use client"

/** Loja (montarLoja do protótipo): vitrine, página do produto e carrinho. O pagamento ainda não existe: "Finalizar compra" fica inativo. */
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '@/libs/axios'
import { Loading } from '@/components/ui/Loading'

type Produto = { id: number; nome: string; cor: string | null; tipo: string; preco: number; imagens: string[] }
type Item = { id: number; tam: string; qtd: number }

const useCarrinho = create<{ itens: Item[]; aberto: boolean; add: (i: Item) => void; mudar: (k: number, d: number) => void; remover: (k: number) => void; abrir: (v: boolean) => void }>()(
    persist((set) => ({
        itens: [], aberto: false,
        add: (n) => set((s) => {
            const x = s.itens.find((i) => i.id === n.id && i.tam === n.tam)
            return { aberto: true, itens: x ? s.itens.map((i) => (i === x ? { ...i, qtd: i.qtd + n.qtd } : i)) : [...s.itens, n] }
        }),
        mudar: (k, d) => set((s) => ({ itens: s.itens.map((i, j) => (j === k ? { ...i, qtd: i.qtd + d } : i)).filter((i) => i.qtd > 0) })),
        remover: (k) => set((s) => ({ itens: s.itens.filter((_, j) => j !== k) })),
        abrir: (v) => set({ aberto: v }),
    }), { name: 'fabr-carrinho', partialize: (s) => ({ itens: s.itens }) }),
)

const TAM = ['P', 'M', 'G', 'GG']
const COR: Record<string, string> = { Branca: '#f3f4f6', Preta: '#111827', Bege: '#e7e1d3', Marrom: '#6b3f2c', Laranja: '#ea6a2a', 'Azul-claro': '#9fdde6', Cinza: '#8d9096', Mostarda: '#c9993f' }
const ehAd = (p: Produto) => p.tipo === 'Adesivo'
const nomeP = (p: Produto) => (ehAd(p) ? 'Adesivo ' : 'Camisa ') + p.nome.trim()
const brl = (v: number) => 'R$ ' + v.toFixed(2).replace('.', ',')

function useProdutos() {
    return useQuery<Produto[]>({ queryKey: ['loja'], queryFn: async () => (await api.get('/loja')).data, staleTime: 1000 * 60 * 30 })
}

const Sacola = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
)

function Gaveta({ produtos }: { produtos: Produto[] }) {
    const { itens, aberto, abrir, mudar, remover } = useCarrinho()
    const [msg, setMsg] = useState('')
    useEffect(() => { if (!aberto) setMsg('') }, [aberto])
    const P = (id: number) => produtos.find((x) => x.id === id)
    const lin = itens.map((i, k) => ({ i, k, p: P(i.id) })).filter((x) => x.p) as { i: Item; k: number; p: Produto }[]
    const total = lin.reduce((s, x) => s + x.i.qtd * x.p.preco, 0)
    if (!aberto) return null
    return (
        <>
            <div onClick={() => abrir(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 80 }} />
            <aside style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(420px,100vw)', background: '#fff', zIndex: 90, display: 'flex', flexDirection: 'column', boxShadow: '-4px 0 24px rgba(0,0,0,.25)' }}>
                <div className="flex items-center justify-between px-5 py-4 border-b"><div className="font-extrabold italic text-xl">SEU CARRINHO</div><button onClick={() => abrir(false)} aria-label="Fechar" className="text-2xl leading-none px-2">×</button></div>
                <div className="flex-1 overflow-y-auto px-5 py-3">
                    {lin.length ? lin.map(({ i, k, p }) => (
                        <div key={k} className="flex gap-3 py-3 border-b">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img alt="" src={p.imagens[0]} className="rounded-md object-cover" style={{ width: 64, height: 96 }} />
                            <div className="flex-1">
                                <div className="font-extrabold italic">{nomeP(p)}</div>
                                <div className="text-xs text-gray-500">{ehAd(p) ? 'Adesivo' : `Camiseta ${p.cor} · Tam. ${i.tam}`}</div>
                                <div className="mt-2 inline-flex items-center border rounded-md">
                                    <button onClick={() => mudar(k, -1)} className="font-bold" style={{ width: 28, height: 28 }}>−</button>
                                    <span className="text-center text-sm font-bold" style={{ width: 28, display: 'inline-block' }}>{i.qtd}</span>
                                    <button onClick={() => mudar(k, 1)} className="font-bold" style={{ width: 28, height: 28 }}>+</button>
                                </div>
                            </div>
                            <div className="text-right"><div className="font-extrabold">{brl(i.qtd * p.preco)}</div><button onClick={() => remover(k)} className="mt-2 text-xs text-gray-500 underline">remover</button></div>
                        </div>
                    )) : <div className="text-gray-500 text-center py-16">Seu carrinho está vazio.</div>}
                </div>
                <div className="px-5 py-4 border-t">
                    <div className="flex justify-between font-extrabold text-lg"><span>Total</span><span>{brl(total)}</span></div>
                    {/* pagamento ainda não existe: botão inativo de propósito */}
                    <button type="button" aria-disabled="true" onClick={() => setMsg(lin.length ? 'Pagamento ainda não disponível. Em breve!' : 'Adicione um produto ao carrinho.')}
                        className="mt-3 w-full bg-black text-white font-extrabold rounded-lg py-3 opacity-40 cursor-not-allowed">FINALIZAR COMPRA</button>
                    <div className="mt-2 text-xs text-gray-500 text-center">{msg}</div>
                </div>
            </aside>
        </>
    )
}

function Topo({ voltar }: { voltar?: boolean }) {
    const { itens, abrir } = useCarrinho()
    const [q, setQ] = useState(0)
    useEffect(() => setQ(itens.reduce((s, i) => s + i.qtd, 0)), [itens])
    return (
        <div className="flex items-center justify-between gap-3" style={{ marginBottom: 32 }}>
            {voltar
                ? <Link href="/loja" className="flex items-center gap-1 font-bold text-sm hover:underline" style={{ padding: '8px 0', width: 'fit-content' }}><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>Voltar</Link>
                : <h1 className="font-extrabold italic uppercase text-3xl">Loja</h1>}
            <button onClick={() => abrir(true)} className="flex items-center font-bold rounded-full bg-white border border-gray-300 hover:border-black text-black transition-colors" style={{ gap: 10, padding: '10px 20px', boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
                <Sacola /><span>Carrinho</span>
                <span className={`flex items-center justify-center rounded-full ${q ? 'bg-[#00C700] text-black' : 'bg-gray-200 text-gray-600'} text-xs font-extrabold`} style={{ minWidth: 24, height: 24, padding: '0 7px' }}>{q}</span>
            </button>
        </div>
    )
}

const Card = ({ p }: { p: Produto }) => (
    <Link href={`/loja/${p.id}`} className="group block bg-white rounded-xl overflow-hidden border border-gray-200 hover:shadow-lg transition-shadow">
        {ehAd(p)
            ? <div className="relative bg-white" style={{ aspectRatio: '1/1', padding: 14 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={`Adesivo ${p.nome}`} loading="lazy" src={p.imagens[0]} className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105" />
            </div>
            : <div className="relative bg-[#e9e9eb]" style={{ aspectRatio: '2/3' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={`${p.nome} ${p.cor}`} loading="lazy" src={p.imagens[0]} className="absolute inset-0 w-full h-full object-cover transition-opacity duration-200 group-hover:opacity-0" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.imagens[1] && <img alt="" loading="lazy" src={p.imagens[1]} className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-200 group-hover:opacity-100" />}
            </div>}
        <div className="max-sm:!p-3" style={{ padding: '16px 18px 20px' }}>
            <div className="font-extrabold italic text-lg leading-tight text-black max-sm:text-base">{nomeP(p)}</div>
            <div className="mt-1 font-extrabold text-black">{brl(p.preco)}</div>
        </div>
    </Link>
)

export function Loja() {
    const { data, isLoading } = useProdutos()
    const [cat, setCat] = useState<'Todos' | 'Camisas' | 'Adesivos'>('Todos')
    const [cor, setCor] = useState('Todas')
    useEffect(() => { document.title = 'FABR Network - Loja' }, [])
    if (isLoading || !data) return <div className="pt-10 text-center"><Loading /></div>
    const L = data
    const cores = ['Todas', ...new Set(L.filter((p) => !ehAd(p)).map((p) => p.cor ?? ''))]
    const nCat = (c: string) => (c === 'Todos' ? L.length : L.filter((p) => (c === 'Adesivos' ? ehAd(p) : !ehAd(p))).length)
    const nCor = (c: string) => L.filter((p) => !ehAd(p) && (c === 'Todas' || p.cor === c)).length
    const porCor = cat === 'Camisas' && cor !== 'Todas'
    const lista = L.filter((p) => (cat === 'Todos' ? true : cat === 'Adesivos' ? ehAd(p) : !ehAd(p) && (cor === 'Todas' || p.cor === cor)))
        .slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt') || (a.cor ?? '').localeCompare(b.cor ?? '', 'pt'))
    const n = porCor ? lista.length : nCat(cat)
    return (
        <div className="px-3 pb-20" style={{ paddingTop: 36 }}>
            <div className="max-w-6xl mx-auto">
                <Topo />
                <div className="flex max-md:flex-col max-md:!gap-4" style={{ gap: 36, alignItems: 'flex-start' }}>
                    <aside className="max-md:!w-full" style={{ width: 210, flex: 'none' }}>
                        <div className="font-extrabold italic uppercase text-sm mb-3 max-md:hidden">Categorias</div>
                        <div className="flex flex-col mb-8 max-md:flex-row max-md:gap-2 max-md:mb-3 max-md:overflow-x-auto">
                            {(['Todos', 'Camisas', 'Adesivos'] as const).map((c) => (
                                <button key={c} onClick={() => setCat(c)}
                                    className={`flex items-center justify-between text-left text-sm py-2 max-md:!border-l-0 max-md:rounded-full max-md:border max-md:!px-4 max-md:gap-2 max-md:shrink-0 ${c === cat ? 'font-extrabold text-black max-md:bg-black max-md:text-white max-md:border-black' : 'text-gray-600 hover:text-black max-md:bg-white max-md:border-gray-300'}`}
                                    style={{ borderLeft: `4px solid ${c === cat ? '#00C700' : 'transparent'}`, paddingLeft: 10 }}>
                                    <span>{c}</span><span className={`text-xs ${c === cat ? 'max-md:text-gray-300' : ''} text-gray-400`}>{nCat(c)}</span>
                                </button>
                            ))}
                        </div>
                        {cat === 'Camisas' && <>
                            <div className="font-extrabold italic uppercase text-sm mb-3 max-md:hidden">Cor</div>
                            <div className="flex flex-col max-md:flex-row max-md:gap-2 max-md:overflow-x-auto max-md:pb-1">
                                {cores.map((c) => (
                                    <button key={c} onClick={() => setCor(c)} className={`flex items-center justify-between text-left text-sm py-1.5 max-md:shrink-0 max-md:rounded-full max-md:border max-md:px-3 max-md:gap-2 ${c === cor ? 'font-extrabold text-black max-md:border-black' : 'text-gray-600 hover:text-black max-md:border-gray-300 max-md:bg-white'}`}>
                                        <span className="flex items-center gap-2">{c === 'Todas' ? <span className="max-md:hidden" style={{ width: 14 }} /> : <span style={{ width: 14, height: 14, borderRadius: '50%', background: COR[c] || '#999', border: '1px solid rgba(0,0,0,.25)', display: 'inline-block' }} />}{c}</span>
                                        <span className="text-xs text-gray-400">{nCor(c)}</span>
                                    </button>
                                ))}
                            </div>
                        </>}
                    </aside>
                    <div className="flex-1 max-md:w-full" style={{ minWidth: 0 }}>
                        <div className="flex items-center justify-between mb-5"><div className="text-sm text-gray-600"><b className="text-black">{n}</b> {n === 1 ? 'produto' : 'produtos'}</div></div>
                        <div className="grid grid-cols-3 max-lg:grid-cols-2 gap-6 max-sm:gap-3">{lista.map((p) => <Card key={p.id} p={p} />)}</div>
                        {!lista.length && <div className="text-gray-500 py-10 text-center">Nenhum produto nesta seleção.</div>}
                    </div>
                </div>
            </div>
            <Gaveta produtos={L} />
        </div>
    )
}

function Ampliada({ src, alt, ad, fechar }: { src: string; alt: string; ad: boolean; fechar: () => void }) {
    const [z, setZ] = useState(false)
    const im = useRef<HTMLImageElement>(null)
    useEffect(() => {
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }
        document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc)
    }, [fechar])
    const pan = (e: React.MouseEvent) => {
        const el = im.current; if (!el) return
        const q = el.getBoundingClientRect(), s = z ? 2.5 : 1, bx = q.width / s, by = q.height / s, cx = innerWidth / 2, cy = innerHeight / 2
        el.style.transformOrigin = Math.max(0, Math.min(100, ((e.clientX - (cx - bx / 2)) / bx) * 100)) + '% ' + Math.max(0, Math.min(100, ((e.clientY - (cy - by / 2)) / by) * 100)) + '%'
    }
    return (
        <div onClick={(e) => { if (e.target === e.currentTarget) return fechar(); setZ(!z); if (!z) pan(e) }} onMouseMove={(e) => z && pan(e)}
            style={{ position: 'fixed', inset: 0, zIndex: 99999, background: ad ? '#fff' : 'rgba(0,0,0,.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: z ? 'zoom-out' : 'zoom-in' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={im} src={src} alt={alt} style={{ maxHeight: '94vh', maxWidth: '94vw', objectFit: 'contain', transition: 'transform .15s ease-out', userSelect: 'none', transform: z ? 'scale(2.5)' : 'scale(1)' }} draggable={false} />
            <button aria-label="Fechar" onClick={(e) => { e.stopPropagation(); fechar() }} style={{ position: 'absolute', top: 18, right: 22, width: 44, height: 44, borderRadius: '50%', background: ad ? '#000' : '#fff', color: ad ? '#fff' : '#000', fontSize: 20, fontWeight: 700, cursor: 'pointer', border: 0 }}>✕</button>
        </div>
    )
}

export function ProdutoLoja({ id }: { id: number }) {
    const { data, isLoading } = useProdutos()
    const add = useCarrinho((s) => s.add)
    const [img, setImg] = useState(0)
    const [tam, setTam] = useState('M')
    const [q, setQ] = useState(1)
    const [amp, setAmp] = useState(false)
    const zi = useRef<HTMLImageElement>(null)
    useEffect(() => { setImg(0) }, [id])
    const P = data?.find((p) => p.id === id)
    useEffect(() => { if (P) document.title = `FABR Network - ${nomeP(P)}` }, [P])
    if (isLoading || !data) return <div className="pt-10 text-center"><Loading /></div>
    if (!P) return <div className="px-3 pt-10 pb-20 text-center text-gray-500">Produto não encontrado. <Link href="/loja" className="underline font-bold">Voltar à loja</Link></div>
    const ad = ehAd(P)
    const mv = (e: React.MouseEvent<HTMLDivElement>) => {
        const q0 = e.currentTarget.getBoundingClientRect()
        if (zi.current) zi.current.style.transformOrigin = ((e.clientX - q0.left) / q0.width) * 100 + '% ' + ((e.clientY - q0.top) / q0.height) * 100 + '%'
    }
    return (
        <div className="px-3 pb-20" style={{ paddingTop: 36 }}>
            <div className="max-w-6xl mx-auto">
                <Topo voltar />
                <div className="grid grid-cols-2 max-md:grid-cols-1 gap-10 max-md:gap-6">
                    <div className="flex gap-3 max-sm:flex-col-reverse">
                        {!ad && <div className="flex flex-col gap-2 max-sm:flex-row">
                            {P.imagens.map((im, k) => (
                                <button key={k} onClick={() => setImg(k)} className={`w-16 rounded-md overflow-hidden border-2 ${k === img ? 'border-black' : 'border-transparent'}`} style={{ aspectRatio: '2/3' }}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img alt="" src={im} className="w-full h-full object-cover" />
                                </button>
                            ))}
                        </div>}
                        <div onClick={() => setAmp(true)} onMouseMove={mv}
                            onMouseEnter={(e) => { mv(e); if (zi.current) zi.current.style.transform = 'scale(2.4)' }}
                            onMouseLeave={() => { if (zi.current) zi.current.style.transform = 'scale(1)' }}
                            className={`flex-1 rounded-xl overflow-hidden ${ad ? 'bg-white' : 'bg-[#e9e9eb]'} relative`} style={{ aspectRatio: ad ? '1/1' : '2/3', cursor: 'zoom-in' }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img ref={zi} alt={P.nome} src={P.imagens[img] ?? P.imagens[0]} className={`w-full h-full ${ad ? 'object-contain' : 'object-cover'}`} style={{ transition: 'transform .15s ease-out', pointerEvents: 'none' }} />
                            <div style={{ position: 'absolute', right: 12, bottom: 12, background: 'rgba(255,255,255,.92)', borderRadius: 999, padding: '6px 12px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 1px 3px rgba(0,0,0,.15)', pointerEvents: 'none' }}>🔍 Clique para ampliar</div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl self-start max-sm:!p-5" style={{ padding: 36 }}>
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">FABR Network</div>
                        <h1 className="mt-1 text-4xl font-extrabold italic leading-tight max-sm:text-3xl">{nomeP(P)}</h1>
                        {!ad && <div className="mt-1 text-gray-600">{P.cor}</div>}
                        <div className="mt-4 text-3xl font-extrabold">{brl(P.preco)}</div>
                        <div className="text-xs text-gray-500">à vista · frete calculado no checkout</div>
                        {!ad && <>
                            <div className="mt-6 text-sm font-bold">Cor: <span className="font-normal text-gray-600">{P.cor}</span></div>
                            <div className="mt-2 flex flex-wrap" style={{ gap: 12 }}>
                                {data.filter((x) => !ehAd(x) && x.nome === P.nome).map((x) => (
                                    <Link key={x.id} href={`/loja/${x.id}`} replace title={x.cor ?? ''} aria-label={x.cor ?? ''} className="flex items-center justify-center rounded-full" style={{ width: 44, height: 44, border: `2px solid ${x.id === P.id ? '#000' : '#d1d5db'}`, padding: 3 }}>
                                        <span style={{ display: 'block', width: '100%', height: '100%', borderRadius: '50%', background: COR[x.cor ?? ''] || '#999', border: '1px solid rgba(0,0,0,.2)' }} />
                                    </Link>
                                ))}
                            </div>
                            <div className="mt-6 text-sm font-bold">Tamanho</div>
                            <div className="mt-2 flex gap-2">
                                {TAM.map((t) => <button key={t} onClick={() => setTam(t)} className={`w-12 h-12 rounded-lg border-2 font-extrabold ${t === tam ? 'bg-black text-white border-black' : 'bg-white border-gray-300 hover:border-black'}`}>{t}</button>)}
                            </div>
                        </>}
                        <div className="mt-6 text-sm font-bold">Quantidade</div>
                        <div className="mt-2 inline-flex items-center border border-gray-300 rounded-lg">
                            <button onClick={() => setQ(Math.max(1, q - 1))} className="font-extrabold text-lg" style={{ width: 40, height: 40 }}>−</button>
                            <span className="text-center font-extrabold" style={{ width: 40, display: 'inline-block' }}>{q}</span>
                            <button onClick={() => setQ(Math.min(10, q + 1))} className="font-extrabold text-lg" style={{ width: 40, height: 40 }}>+</button>
                        </div>
                        <button onClick={() => { add({ id: P.id, tam: ad ? '' : tam, qtd: q }); setQ(1) }} className="mt-6 w-full bg-[#00C700] text-black font-extrabold italic text-lg rounded-lg py-3 hover:brightness-95">ADICIONAR AO CARRINHO</button>
                        <ul className="mt-6 text-sm text-gray-600 list-disc pl-5 leading-relaxed">
                            {ad ? <><li>Adesivo em vinil, recortado</li><li>Produto oficial FABR Network</li></>
                                : <><li>100% algodão, modelagem unissex</li><li>Estampa frente e costas</li><li>Produto oficial FABR Network</li></>}
                        </ul>
                    </div>
                </div>
            </div>
            {amp && <Ampliada src={P.imagens[img] ?? P.imagens[0]} alt={P.nome} ad={ad} fechar={() => setAmp(false)} />}
            <Gaveta produtos={data} />
        </div>
    )
}
