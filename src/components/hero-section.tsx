import { Heading, Text } from "./base";
import { HeroArt } from "./hero-art";
import { ArrowRightIcon } from "./icons";

export function HeroSection() {
  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-stone-200 p-6 sm:p-10">
      <HeroArt />
      <Heading className="sr-only">Seheon Yu</Heading>
      <Text className="relative ml-auto w-fit max-w-64 bg-stone-200 px-3 py-2 text-base/6! text-stone-800!">
        I’m Seheon Yu, an aspiring product engineer. Here’s a selection of my
        work.
      </Text>
      <div className="absolute bottom-6 left-6 flex max-w-64 flex-col items-start bg-stone-200 p-3 sm:bottom-10 sm:left-10">
        <Heading level={2} className="text-stone-950!">
          Exhibition This way
        </Heading>
        <Text lang="en" className="text-stone-800!">
          Scroll down to explore the exhibition from left to right.
        </Text>
        <ArrowRightIcon className="size-16 sm:size-24" />
      </div>
    </div>
  );
}
