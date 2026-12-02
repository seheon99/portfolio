"use client";

import { useEffect, useState } from "react";

import { ArtworkSelector } from "./artwork-selector";
import { HeroArt } from "./hero-art";
import {
  isHeroEffect,
  selectHeroEffect,
  type HeroEffect,
} from "./hero-typography";

function readEffect() {
  return new URLSearchParams(window.location.search).get("effect");
}

export function HeroExhibit() {
  const [effect, setEffect] = useState<HeroEffect>();

  useEffect(() => {
    // The random opening pick depends on the URL and must stay client-only.
    setEffect(selectHeroEffect(readEffect()));

    function onPopState() {
      const requested = readEffect();
      if (isHeroEffect(requested)) setEffect(requested);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function select(next: HeroEffect) {
    if (next === effect) return;
    setEffect(next);
    const url = new URL(window.location.href);
    url.searchParams.set("effect", next);
    window.history.replaceState(window.history.state, "", url);
  }

  if (!effect) return null;

  return (
    <>
      <HeroArt effect={effect} />
      <ArtworkSelector
        value={effect}
        onChange={select}
        className="absolute top-6 left-1/2 z-10 -translate-x-1/2 sm:top-10"
      />
    </>
  );
}
