import path from "node:path";

import { readContentFrom, worksOf } from "../../src/content/vault";

import type { Topic } from "../../src/entities/work";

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

/** The address of a Work's page, or of the Machine Room's. */
export const pathOf = (topic: Topic) =>
  topic.id === machineRoom.id ? `/${topic.id}` : `/works/${topic.id}`;

/** Every page of the exhibition, in the order of the direct list. */
export const pages = [...worksOf(content), machineRoom].map((topic) => ({
  ko: topic.title.ko,
  en: topic.title.en,
  path: pathOf(topic),
}));
