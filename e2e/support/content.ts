import path from "node:path";

import { readContentFrom, worksOf } from "../../src/content/vault";
import { topicPath, type Exhibit } from "../../src/entities/work";

/*
 * What the tests expect comes from the content, read the same way the build reads it: the vault in `vault/`,
 * or the folder named by VAULT_DIR. A changed sentence, a new order, or a Work or Exhibit added or removed
 * changes these values and so does not change what the tests check. No test names a Work, its order or an Exhibit.
 */
export const content = readContentFrom(
  process.env.VAULT_DIR ?? path.join(process.cwd(), "vault")
);

export const rooms = content.floorPlan.rooms;
export const machineRoom = content.machineRoom;
export const [firstWork] = content.mainWorks;

/** The Korean title of the Work that holds an Exhibit. Two Works may share an Exhibit name, so names do not tell them apart. */
export function workTitleOf(exhibit: Exhibit): string {
  const owner = [...worksOf(content), machineRoom].find((topic) =>
    topic.exhibits.some(({ id }) => id === exhibit.id)
  );
  if (!owner) throw new Error(`no Work holds the Exhibit ${exhibit.id}`);
  return owner.title.ko;
}

/** Every page of the exhibition, in the order of the direct list. */
export const pages = [...worksOf(content), machineRoom].map((topic) => ({
  ko: topic.title.ko,
  en: topic.title.en,
  path: topicPath(topic),
}));
