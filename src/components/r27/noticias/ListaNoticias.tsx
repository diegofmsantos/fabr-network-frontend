"use client"

import Link from 'next/link'
import Image from 'next/image'
import { Loading } from '@/components/ui/Loading'
import { useNoticias } from '@/hooks/queries'
import { createSlug } from '@/utils/helpers/formatUrl'

/** posts de Scout (Game Preview / Game Recap) ficam na página Scout, como no protótipo */
export const ehScout = (titulo: string) => /^Game (Preview|Recap):/i.test(titulo)

export function ListaNoticias({ scout }: { scout?: boolean }) {
    const {
        data: todasNoticias = [],
        isLoading: loading
    } = useNoticias()

    const noticias = todasNoticias.filter(n => n.tipo !== 'REDZONE' && ehScout(n.titulo) === !!scout)

    if (loading) {
        return (
            <div className="min-h-screen bg-[#ECECEC] flex justify-center items-center">
                <Loading />
            </div>
        )
    }

    return (
        <div className="bg-[#ECECEC] min-h-screen pb-20 pt-4 lg:pt-6 max-w-[900px] mx-auto xl:max-w-none xl:mx-0 xl:px-3 xl:pt-6">
            <div className="mx-auto max-w-7xl px-4 mt-20 mb-10 xl:mt-0 xl:px-0">
                {!noticias.length && <div className="bg-white rounded-lg py-16 text-center text-gray-500 font-semibold">{scout ? 'Nenhum relatório de scout publicado ainda.' : 'Nenhuma notícia publicada ainda.'}</div>}
                <div className="grid grid-cols-1 gap-6">
                    {noticias.map((noticia) => (
                        <Link href={`/noticias/${noticia.id}/${createSlug(noticia.titulo)}`} key={noticia.id}>
                            <div className="rounded-lg overflow-hidden shadow-lg bg-white flex flex-col md:flex-row md:h-60">
                                <div className="relative w-full md:w-2/5 h-48 md:h-full">
                                    <Image
                                        src={noticia.imagem}
                                        alt={noticia.titulo}
                                        width={800}
                                        sizes="(max-width: 768px) 100vw, 360px"
                                        height={600}
                                        className="object-cover w-full h-full"
                                    />
                                </div>
                                <div className="flex flex-col justify-between w-full md:w-3/5 p-4">
                                    <div>
                                        <h2 className="text-xl font-bold mb-2">{noticia.titulo}</h2>
                                        <p className="text-black">{noticia.subtitulo}</p>
                                    </div>
                                    <div className="flex justify-between items-center text-sm text-black mt-4">
                                        <div className="flex items-center gap-3">
                                            <div className="relative w-10 h-10">
                                                <Image
                                                    src={noticia.autorImage || '/placeholder-avatar.png'}
                                                    alt={noticia.autor}
                                                    fill
                                                    sizes="40px"
                                                    className="rounded-full object-cover"
                                                    onError={(e) => {
                                                        const target = e.target as HTMLImageElement;
                                                        target.src = '/placeholder-avatar.png';
                                                    }}
                                                />
                                            </div>
                                            <span className="font-medium">Por {noticia.autor}</span>
                                        </div>
                                        <span>{new Date(noticia.createdAt).toLocaleDateString('pt-BR')}</span>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    )
}