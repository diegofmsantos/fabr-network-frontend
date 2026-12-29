import type { Metadata } from "next"
import "./globals.css"
import { Poppins } from "next/font/google"
import Image from "next/image"
import Link from "next/link"
import { Analytics } from '@vercel/analytics/react'
import { Suspense } from "react"
import Script from "next/script"
import { QueryProvider } from "@/providers/query-provider"
import Sidebar from "@/components/Sidebar"
import { TemporadaSelector } from "@/components/ui/TemporadaSelector"
import { TopBar } from "@/components/layout/TopBar"

const poppins = Poppins({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900']
})

export const metadata: Metadata = {
  metadataBase: new URL('https://fabrnetwork.com.br/'),
  title: {
    default: 'FABR Network',
    template: 'FABR Network - %s'
  },
  description: "O banco de dados do futebol americano do Brasil.",
  keywords: ['FABR', 'FABR-Network', 'BFA', 'Futebol Americano Brasil', 'Futebol Americano', 'NFL', 'NFL Brasil', 'ESPN',
    'Futebol Americano Brasileiro', 'Flag', 'Flag Football', 'Brasileirão de Futebol Americano', 'Brasileirão', 'CBFA', 'Liga BFA', 'Salão Oval',
    'Mapa do FABR', 'Brasil Bowl', 'Super Bowl', 'Times de Futebol Americano Brasil', 'Campeonato Brasileiro de Futebol Americano', 'Football Brasil',
    'Touchdown Brasil', 'Playoffs BFA', 'Ranking Nacional FA', 'Estatísticas Futebol Americano', 'Jogadores Brasileiros FA', 'Copa Brasil FA', 'Conferências BFA',
    'Divisões BFA', 'Draft Brasil FA', 'Quarterback Brasil', 'Temporada Regular BFA', 'Combine Brasil', 'Scouting Brasil FA', 'Bowl Games Brasil',
    'Torneios Regionais FA', 'Desenvolvimento FA Brasil', 'Seleção Brasileira FA', 'Wide Receiver Brasil', 'Running Back Brasil', 'Defensive End Brasil',
    'Safety Brasil', 'Linebacker Brasil', 'Special Teams Brasil', 'Placekicker Brasil', 'Punter Brasil', 'Cornerback Brasil', 'Tight End Brasil',
    'Final Nacional FA', 'Semifinal BFA', 'Norte Bowl', 'Sul Bowl', 'Nordeste Bowl', 'Centro-Oeste Bowl', 'Sudeste Bowl', 'Tryouts Brasil FA', 'Preseason BFA',
    'All-Star Game Brasil FA', 'Field Goal Brasil', 'Extra Point Brasil', 'Two Point Conversion', 'Fair Catch Brasil', 'Snap Brasil', 'Huddle Brasil', 'Blitz Brasil FA',
    'Tackle Brasil', 'Cheerleaders FA Brasil', 'Torcida Organizada FA', 'Brasil Onças', 'Almirantes FA', 'Brown Spiders', 'Caruaru Wolves', 'Coritiba Crocodiles', 'Cuiabá Arsenal',
    'Istepôs FA', 'João Pessoa Espectros', 'Manaus FA', 'Mossoró Petroleiros', 'Moura Lacerda Dragons', 'Porto Velho Miners', 'Remo FA', 'Santa Maria Soldiers', 'Sergipe Redentores',
    'Recife Mariners', 'Timbó Rex', 'Galo FA', 'Rondonópolis Hawks', 'Cavalaria 2 de Julho', 'América Locomotiva', 'Fortaleza Tritões', 'Tubarões do Cerrado', 'Vasco Almirantes',
    'Remo FA', 'Sinop Coyotes', 'Rio Preto Weilers', 'Flamengo Imperadores', 'Guarulhos Rhynos', 'Six Spartans', 'Cruzeiro FA', 'Gama Leões de Judá', 'Corinthians Steamrollers',
    'Paraná HP', 'Tritões'
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-br" className={poppins.className}>
      <head>
        {/* Viewport e configurações básicas */}
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, user-scalable=no" />
        <meta name="mobile-web-app-capable" content="yes" />

        {/* Configurações para Safari/iOS */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="FABR-Network" />

        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="FABR-Network" />
        <meta property="og:locale" content="pt_BR" />

        {/* Links */}
        <link rel="manifest" href="/manifest.json" />
        <link rel="shortcut icon" href="/assets/favicon.png" type="image/x-icon" />
      </head>
      <body className="bg-[#ECECEC]">
        <QueryProvider>
          <header className="w-full h-16 bg-black flex justify-between items-center gap-3 px-4 xl:hidden">
            <Link href="/" className="w-32 shrink-0 flex justify-center items-center sm:w-40">
              <Image
                src="/assets/logo-fabr-color.png"
                alt="Fabr Network Logo"
                width={190}
                height={95}
                className="w-full h-auto object-contain"
                priority
                quality={85}
              />
            </Link>
            <TemporadaSelector />
          </header>
          <Sidebar />
          {/* coluna de conteúdo: no desktop fica à direita do sidebar, com a barra do topo (banner + abas) */}
          <div className="xl:ml-[384px] xl:w-[calc(100%-400px)] xl:max-w-[900px] 2xl:ml-[calc(50%-312px)] 2xl:w-[1040px] 2xl:max-w-none">
            <TopBar />
            <Suspense fallback={<div></div>}>
              {children}
            </Suspense>
          </div>
        </QueryProvider>
        <Analytics />
        {/* tradução da interface (PT · EN · ES), mesma camada do protótipo */}
        <Script src="/i18n/traducao.js" strategy="afterInteractive" />
      </body>
    </html>
  )
}