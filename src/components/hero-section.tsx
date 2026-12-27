import { Heading, Text } from "./base";
import { ExhibitionEntrance } from "./exhibition-entrance";
import { HeroExhibit } from "./hero-exhibit";
import { ArrowRightIcon } from "./icons";
import { LiquidGlass } from "./liquid-glass";

export function HeroSection() {
  return (
    <div className="relative h-dvh w-screen overflow-clip bg-stone-200 p-6 sm:p-10">
      <HeroExhibit />
      <Heading className="sr-only">Seheon Yu</Heading>
      {/* Phone: just above the panel. Wider: the free bottom right corner. */}
      <ExhibitionEntrance className="absolute bottom-62 left-1/2 z-10 -translate-x-1/2 sm:right-4 sm:bottom-10 sm:left-auto sm:translate-x-0 md:right-10" />
      <LiquidGlass className="absolute bottom-6 left-1/2 flex w-[min(20rem,calc(100%-3rem))] -translate-x-1/2 flex-col items-center px-8 py-6 text-center sm:bottom-10">
        <Heading level={2} className="text-stone-950!">
          Exhibition This way
        </Heading>
        <Text lang="en" className="text-stone-800!">
          Scroll down to explore the exhibition from left to right.
        </Text>
        <ArrowRightIcon className="size-16 sm:size-24" />
      </LiquidGlass>
    </div>
  );
}
