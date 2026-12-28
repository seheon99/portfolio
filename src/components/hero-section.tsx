import { Heading } from "./base";
import { ExhibitionEntrance } from "./exhibition-entrance";
import { HeroExhibit } from "./hero-exhibit";

export function HeroSection() {
  return (
    <div
      id="first-screen"
      className="relative h-dvh w-screen snap-start overflow-clip bg-sheet p-6 sm:p-10"
    >
      <HeroExhibit />
      <Heading className="sr-only">Seheon Yu</Heading>
      <ExhibitionEntrance
        href="#exhibition"
        className="absolute bottom-10 left-1/2 z-10 -translate-x-1/2 md:right-10 md:left-auto md:translate-x-0"
      />
    </div>
  );
}
