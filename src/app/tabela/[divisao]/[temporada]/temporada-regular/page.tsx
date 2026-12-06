"use client"

import { useEffect, useState } from 'react'
import { useParams, useRouter, usePathname } from 'next/navigation'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { useClassificacaoSuperliga } from '@/hooks/useSuperliga'
import { useJogosSuperliga } from '@/hooks/useJogos'
import { useRodadas } from '@/hooks/useRodadas'
import Image from 'next/image'
import Link from 'next/link'
import { ImageService } from '@/utils/services/ImageService'
import { Loading } from '@/components/ui/Loading'
import { getSuperligaNavigation } from '@/utils/superliga-navigation'

const getConferenciaColor = (tipo: string) => {
  switch (tipo) {
    case 'SUDESTE': return 'bg-red-600'
    case 'SUL': return 'bg-cyan-500'
    case 'NORDESTE': return 'bg-orange-500'
    case 'CENTRO NORTE': return 'bg-green-600'
    case 'NORTE': return 'bg-red-700'   // D2
    default: return 'bg-black'
  }
}

// Times eliminados por decisão disciplinar: ficam sempre na última posição do regional.
// Chave: temporada -> nomes dos times.
const TIMES_DESCLASSIFICADOS: Record<string, string[]> = {
  '2026': ['Spartans FA'],
}

const ordenarComDesclassificados = (times: any[], temporada: string) => {
  const desclassificados = TIMES_DESCLASSIFICADOS[temporada] ?? []
  if (!desclassificados.length) return times
  const classificados = times.filter((t) => !desclassificados.includes(t.time?.nome))
  const eliminados = times.filter((t) => desclassificados.includes(t.time?.nome))
  return [...classificados, ...eliminados].map((t, i) => ({ ...t, posicao: i + 1 }))
}

const QuadroRodadas = ({
  rodadas,
  conferenciaKey,
  temporada,
  divisao,
}: {
  rodadas: any
  conferenciaKey: string
  temporada: string
  divisao: string
}) => {
  const capitalizadoComHifen: Record<string, string> = {
    'SUDESTE': 'Sudeste',
    'SUL': 'Sul',
    'NORDESTE': 'Nordeste',
    'CENTRO NORTE': 'Centro-Norte',
    'NORTE': 'Norte',
  }

  const blocoRodadas: Record<string, any[]> = (() => {
    if (!rodadas) return {}
    const candidatas = [
      conferenciaKey,
      capitalizadoComHifen[conferenciaKey],
      conferenciaKey.toUpperCase(),
      conferenciaKey.toUpperCase().replace(/-/g, ' '),
    ].filter(Boolean) as string[]
    for (const chave of candidatas) {
      if (rodadas[chave]) return rodadas[chave]
    }
    return {}
  })()

  const rodadasDisponiveis = Object.keys(blocoRodadas)
    .map(n => parseInt(n, 10))
    .filter(n => !isNaN(n))
    .sort((a, b) => a - b)

  const primeiraRodada = rodadasDisponiveis.length > 0 ? rodadasDisponiveis[0] : 1

  // Abre direto na próxima rodada a acontecer (primeira com algum jogo ainda
  // não finalizado). Se a temporada já terminou, cai na última rodada.
  const rodadaPadrao = (() => {
    if (rodadasDisponiveis.length === 0) return primeiraRodada
    const proxima = rodadasDisponiveis.find(n => {
      const jogosDaRodada: any[] = blocoRodadas[n] || []
      return jogosDaRodada.some(jogo => jogo.status !== 'FINALIZADO')
    })
    return proxima !== undefined ? proxima : rodadasDisponiveis[rodadasDisponiveis.length - 1]
  })()

  const [rodadaAtiva, setRodadaAtiva] = useState(rodadaPadrao)

  useEffect(() => {
    if (rodadasDisponiveis.length > 0 && !rodadasDisponiveis.includes(rodadaAtiva)) {
      setRodadaAtiva(rodadaPadrao)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(rodadasDisponiveis)])

  const irAnterior = () => {
    const idx = rodadasDisponiveis.indexOf(rodadaAtiva)
    setRodadaAtiva(idx <= 0 ? rodadasDisponiveis[rodadasDisponiveis.length - 1] : rodadasDisponiveis[idx - 1])
  }
  const irProxima = () => {
    const idx = rodadasDisponiveis.indexOf(rodadaAtiva)
    setRodadaAtiva(idx === -1 || idx === rodadasDisponiveis.length - 1 ? rodadasDisponiveis[0] : rodadasDisponiveis[idx + 1])
  }

  const jogosRodada: any[] = blocoRodadas?.[rodadaAtiva] || []

  return (
    <div className="bg-white rounded-lg p-3 mr-2 min-w-[300px] md:min-w-[650px] md:mr-4 xl:min-w-[280px] 2xl:pr-3 xl:mt-12">
      <div className={`flex items-center justify-between mb-4 text-white px-4 py-2 rounded-t-lg ${getConferenciaColor(conferenciaKey)}`}>
        <button onClick={irAnterior} className="p-1 hover:bg-black/20 rounded transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h3 className="font-bold text-lg">{rodadaAtiva}ª Rodada</h3>
        <button onClick={irProxima} className="p-1 hover:bg-black/20 rounded transition-colors">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-3">
        {jogosRodada.length > 0 ? (
          jogosRodada.map((jogo: any) => (
            <div key={jogo.id} className="flex flex-col items-center justify-between p-1 border bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Image
                    src={ImageService.getTeamLogo(jogo.timeCasa.nome)}
                    alt={`Logo ${jogo.timeCasa.nome}`}
                    width={32} height={32} className="rounded"
                    onError={(e) => ImageService.handleTeamLogoError(e, jogo.timeCasa.nome)}
                  />
                  <span className="font-medium text-sm">{jogo.timeCasa.sigla}</span>
                  <div className="text-right">
                    {jogo.status === 'FINALIZADO' ? (
                      <div className="text-sm font-bold">{jogo.placarCasa} x {jogo.placarVisitante}</div>
                    ) : jogo.status === 'ADIADO' ? (
                      <div className="text-sm text-yellow-600">ADIADO</div>
                    ) : (
                      <div className="text-sm">-</div>
                    )}
                  </div>
                  <span className="font-medium text-sm">{jogo.timeVisitante.sigla}</span>
                  <Image
                    src={ImageService.getTeamLogo(jogo.timeVisitante.nome)}
                    alt={`Logo ${jogo.timeVisitante.nome}`}
                    width={32} height={32} className="rounded"
                    onError={(e) => ImageService.handleTeamLogoError(e, jogo.timeVisitante.nome)}
                  />
                </div>
              </div>
              <div className={`text-xs font-semibold ${jogo.status === 'FINALIZADO' ? 'text-green-600' :
                  jogo.status === 'AO VIVO' ? 'text-red-600' :
                    jogo.status === 'ADIADO' ? 'text-yellow-600' : 'text-black'
                }`}>
                {jogo.status === 'FINALIZADO' ? 'Finalizado' :
                  jogo.status === 'AO VIVO' ? 'Ao Vivo' :
                    jogo.status === 'ADIADO' ? 'Adiado' : 'Agendado'}
              </div>
              {jogo.dataJogo && (
                <div className="text-xs text-black mt-0.5">
                  {(() => {
                    const [datePart, timePart] = jogo.dataJogo.split('T')
                    const [ano, mes, dia] = datePart.split('-')
                    const hora = timePart ? timePart.substring(0, 5) : null
                    return hora && hora !== '00:00'
                      ? `${dia}/${mes}/${ano} às ${hora}h`
                      : `${dia}/${mes}/${ano}`
                  })()}
                </div>
              )}
              {jogo.status === 'FINALIZADO' && (
                <Link
                  href={`/tabela/${divisao}/${temporada}/jogo/${jogo.id}`}
                  className="text-[10px] text-gray-300 italic uppercase my-1 hover:underline font-semibold bg-[#272731] py-1 px-2 rounded-lg"
                >
                  Saiba como foi
                </Link>
              )}
            </div>
          ))
        ) : (
          <div className="text-center text-black py-4">
            <p className="text-sm">Nenhum jogo encontrado</p>
            <p className="text-xs">para esta rodada</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function TemporadaRegularPage() {
  const params = useParams()
  const router = useRouter()
  const pathname = usePathname()
  const temporada = params.temporada as string
  const divisao = params.divisao as string  // 'd1' ou 'd2'

  const { data: classificacao, isLoading: loadingClassificacao, error: errorClassificacao } = useClassificacaoSuperliga(temporada)
  const { data: jogos = [], isLoading: loadingJogos, error: errorJogos } = useJogosSuperliga(temporada, { fase: 'TEMPORADA REGULAR' })
  const { data: rodadas, isLoading: loadingRodadas, error: errorRodadas } = useRodadas(temporada)

  useEffect(() => {
    document.title = `FABR Network - Superliga ${divisao.toUpperCase()} ${temporada}`
  }, [temporada, divisao])

  // Usa o utilitário centralizado que já conhece [divisao]/[temporada]
  const navigation = getSuperligaNavigation(pathname, divisao, temporada)

  if (loadingClassificacao || loadingJogos || loadingRodadas) return <Loading />

  if (errorClassificacao || errorJogos || errorRodadas || !classificacao) {
    return (
      <div className="min-h-screen bg-[#ECECEC] flex items-center justify-center">
        <div className="text-center p-8">
          <Calendar className="w-16 h-16 text-black mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Superliga não encontrada</h3>
          <p className="text-black mb-6">
            A Superliga {divisao.toUpperCase()} {temporada} ainda não foi criada ou não há dados disponíveis.
          </p>
          <Link href="/" className="bg-[#63E300] text-black px-4 py-2 rounded-md font-semibold hover:bg-[#50B800] transition-colors">
            Voltar para Times
          </Link>
        </div>
      </div>
    )
  }

  const conferencias = Object.entries(classificacao)

  return (
    <div className="min-h-screen overflow-x-hidden xl:overflow-x-visible">
      <div className="w-full max-w-5xl absolute overflow-x-hidden xl:static xl:max-w-none xl:overflow-x-visible">
        <div className="w-full border-black bg-[#ECECEC] border-b mt-20 px-3 fixed z-50 md:h-14 md:pt-2 xl:sticky xl:top-[var(--topbar-h,180px)] xl:z-30 xl:h-auto xl:mt-0 xl:pt-1 xl:pb-4 xl:border-gray-300">
          <div className="flex items-center justify-between gap-4">
            <button
              className={`p-2 hover:bg-gray-100 rounded-md transition-colors ${!navigation.prev ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              onClick={() => navigation.prev && router.push(navigation.prev.path)}
              disabled={!navigation.prev}
              title={navigation.prev?.title || 'Primeira página'}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[19px] font-extrabold italic leading-[55px] tracking-[-2px] text-black min-[375px]:text-[22px] min-[425px]:text-[26px] md:text-3xl xl:text-4xl">
              TEMPORADA <span className='ml-2'>REGULAR</span>
            </h1>
            <button
              className={`p-2 hover:bg-gray-100 rounded-md transition-colors ${!navigation.next ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              onClick={() => navigation.next && router.push(navigation.next.path)}
              disabled={!navigation.next}
              title={navigation.next?.title || 'Última página'}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="space-y-8 mb-24 pt-44 md:ml-8 xl:ml-0 xl:pt-6">
          {conferencias.map(([conferenciaKey, conferencia]: [string, any]) => (
            <div key={conferenciaKey} className="ml-3 w-full flex flex-col justify-between items-center gap-8 pr-4 xl:flex-row xl:items-start xl:mb-16 xl:gap-4 xl:pr-0 max-w-5xl overflow-x-hidden">
              <div className="max-w-2xl space-y-10 w-full pr-2">
                {conferencia?.regionais && Array.isArray(conferencia.regionais) ? conferencia.regionais.map((regional: any) => (
                  <div key={regional.regionalId} className="w-full">
                    <div className="text-white py-1 flex flex-col items-start gap-1">
                      <span className={`${getConferenciaColor(conferencia.tipo)} text-md font-medium px-2 py-1 rounded`}>
                        {conferencia.nome}
                      </span>
                      <h3 className="font-extrabold italic leading-[55px] tracking-[-2px] uppercase text-2xl text-black">{regional.nome}</h3>
                    </div>

                    <div className="bg-white w-full rounded-lg shadow-sm border overflow-hidden p-6 min-w-[320px] max-w-[650px]">
                      <div className="grid grid-cols-8 gap-3 pb-4 border-b text-black">
                        <div>#</div>
                        <div className="col-span-2 font-bold">TIME</div>
                        <div className="col-span-5 flex justify-between md:justify-evenly md:gap-1">
                          <div className="text-center font-bold">V</div>
                          <div className="text-center font-bold">D</div>
                          <div className="text-center font-bold">P+</div>
                          <div className="text-center font-bold">P-</div>
                          <div className="text-center font-bold">S</div>
                        </div>
                      </div>

                      <div className="space-y-4 mt-4">
                        {regional?.times && Array.isArray(regional.times) ? ordenarComDesclassificados(regional.times, temporada).map((time: any) => (
                          <div key={time.timeId} className="grid grid-cols-8 py-2 md:items-end border-b">
                            <div className="text-black text-sm">{time.posicao}º</div>
                            <div className="col-span-2 -ml-3 -mt-2 flex items-end">
                              <Image
                                src={ImageService.getTeamLogo(time.time.nome)}
                                alt={`Logo ${time.time.nome}`}
                                width={30} height={30}
                                className="mr-3 md:-ml-10 md:mr-2 rounded"
                                onError={(e) => ImageService.handleTeamLogoError(e, time.time.nome)}
                              />
                              <span className="text-[14px] font-bold text-black text-wrap md:text-[15px] md:hidden">{time.time.sigla}</span>
                              <span className="hidden md:block text-[15px] text-black whitespace-nowrap">{time.time.nome}</span>
                            </div>
                            <div className="col-span-5 flex justify-between md:justify-evenly md:gap-1">
                              <div className="text-center text-sm md:text-base">{time.vitorias}</div>
                              <div className="text-center text-sm md:text-base">{time.derrotas || (time.jogos - time.vitorias)}</div>
                              <div className="text-center text-sm md:text-base">{time.pontosPro}</div>
                              <div className="text-center text-sm md:text-base">{time.pontosContra}</div>
                              <div className="text-center text-sm md:text-base">{time.saldo}</div>
                            </div>
                          </div>
                        )) : (
                          <div className="text-center py-4 text-black">Nenhum time encontrado neste regional</div>
                        )}
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8 text-black">Dados da conferência não disponíveis</div>
                )}
              </div>

              <QuadroRodadas
                rodadas={rodadas}
                conferenciaKey={conferenciaKey}
                temporada={temporada}
                divisao={divisao}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}