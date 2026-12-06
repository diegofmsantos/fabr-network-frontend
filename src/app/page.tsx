import { Lista } from "@/components/Lista"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "FABR-Network - Equipes",
}

export default async function Page() {

  return (
    <div className="text-[#1414E] z-20 bg-[#ECECEC] lg:mr-40 xl:mr-0">
      {/* no desktop a aba "Times" do menu do topo faz o papel deste título */}
      <h1 className="fixed inline-block w-full p-2 z-40 text-[53px] bg-[#ECECEC] text-[#272731] px-2 font-extrabold italic leading-[55px] pt-24 tracking-[-5px]
        lg:ml-32 xl:hidden">
        ESCOLHA SEU TIME
      </h1>
      <Lista />
    </div>
  )
}
