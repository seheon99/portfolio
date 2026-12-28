"use client";

import { useEffect } from "react";

import { markSeen } from "./visit";

/** On the page of a Work: records that the visitor has seen it, whichever way they opened it. */
export function SeenWork({ workId }: { workId: string }) {
  useEffect(() => markSeen(workId), [workId]);
  return null;
}
