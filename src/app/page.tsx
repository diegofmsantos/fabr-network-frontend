import { Lista } from "@/components/Lista"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "FABR-Network - Equipes",
}

export default function Page() {
  return (
    <div className="z-20 bg-[#ECECEC]">
      <h1 className="sr-only">Escolha seu time</h1>
      <Lista />
    </div>
  )
}
