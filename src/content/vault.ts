import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "yaml";

import type {
  Accent,
  Block,
  Drawing,
  DrawingEntry,
  DrawingScale,
  Exhibit,
  Labelled,
  MainWork,
  SubWork,
  Topic,
} from "@/entities/work";
import type { BilingualString } from "@/types";

/*
 * The exhibition's content, read from the vault at build time. This is the only module that reads the vault.
 * It stops the build on the first file it cannot use, and the message names the file and the reason.
 */

const VAULT = path.join(process.cwd(), "vault");
const SCALES = ["1:1000", "1:200", "1:50", "1:5"];
const ACCENTS: Accent[] = ["blue", "orange", "lime"];

export interface Content {
  site: { title: string; description: string };
  floorPlan: {
    name: string;
    title: string;
    description: string;
    rooms: { entrance: string; subWorks: string; exit: string };
  };
  exit: {
    title: string;
    description: string;
    farewell: string;
    designer: string;
    tools: string;
    typefaces: string;
    labels: Record<
      "seen" | "shown" | "design" | "tools" | "fonts" | "contacts",
      string
    >;
    contacts: { label: string; href: string }[];
  };
  mainWorks: MainWork[];
  subWorks: SubWork[];
  machineRoom: Topic;
}

let cached: Content | undefined;

/** The content of the exhibition. Read once per build. */
export function getContent(): Content {
  return (cached ??= readContent());
}

/** The Works in the order of the route: the Main Works, then the Sub Works. */
export const worksOf = (content: Content): (MainWork | SubWork)[] => [
  ...content.mainWorks,
  ...content.subWorks,
];

/** Everything with a page of its own. */
export const topicsOf = (content: Content): Topic[] => [
  ...worksOf(content),
  content.machineRoom,
];

function fail(file: string, reason: string): never {
  throw new Error(`vault/${file}: ${reason}`);
}

/** Reads the properties of a file, and names the file and the property when one is missing or wrong. */
class Fields {
  constructor(
    private readonly file: string,
    private readonly data: unknown,
    private readonly at = ""
  ) {
    if (typeof data !== "object" || data === null || Array.isArray(data))
      fail(
        file,
        at
          ? `\`${at.slice(0, -1)}\` must hold properties`
          : "the frontmatter must hold properties"
      );
  }

  private get(key: string): unknown {
    const value = (this.data as Record<string, unknown>)[key];
    if (value === undefined)
      fail(this.file, `missing required property \`${this.at}${key}\``);
    return value;
  }

  has(key: string): boolean {
    return (this.data as Record<string, unknown>)[key] !== undefined;
  }

  text(key: string): string {
    const value = this.get(key);
    if (typeof value !== "string" || value.trim() === "")
      fail(this.file, `property \`${this.at}${key}\` must be text`);
    return value;
  }

  optionalText(key: string): string | undefined {
    return this.has(key) ? this.text(key) : undefined;
  }

  flag(key: string): boolean {
    const value = this.get(key);
    if (typeof value !== "boolean")
      fail(this.file, `property \`${this.at}${key}\` must be true or false`);
    return value;
  }

  texts(key: string): string[] {
    const value = this.get(key);
    if (!Array.isArray(value) || !value.every((v) => typeof v === "string"))
      fail(this.file, `property \`${this.at}${key}\` must be a list of text`);
    return value as string[];
  }

  object(key: string): Fields {
    return new Fields(this.file, this.get(key), `${this.at}${key}.`);
  }

  list(key: string): Fields[] {
    const value = this.get(key);
    if (!Array.isArray(value))
      fail(this.file, `property \`${this.at}${key}\` must be a list`);
    return value.map(
      (item, i) => new Fields(this.file, item, `${this.at}${key}[${i}].`)
    );
  }
}

function readFile(file: string): { front: Fields; body: string } {
  const full = path.join(VAULT, file);
  if (!existsSync(full)) fail(file, "the file does not exist");
  const match = readFileSync(full, "utf8").match(
    /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/
  );
  if (!match)
    fail(
      file,
      "no frontmatter: the file must start with a --- block of properties"
    );
  let data: unknown;
  try {
    data = parse(match[1]);
  } catch (error) {
    fail(
      file,
      `the properties are not valid YAML: ${(error as Error).message}`
    );
  }
  return { front: new Fields(file, data), body: match[2] };
}

function loadDrawings(): Map<string, Drawing> {
  const dir = path.join(VAULT, "drawings");
  const drawings = new Map<string, Drawing>();
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".svg")) continue;
    const source = readFileSync(path.join(dir, name), "utf8");
    const match = source.match(
      /<svg\b[^>]*?\sviewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>\s*$/
    );
    if (!match) fail(`drawings/${name}`, "not an SVG drawing with a viewBox");
    drawings.set(name, { name, viewBox: match[1], body: match[2] });
  }
  return drawings;
}

function drawingNamed(
  drawings: Map<string, Drawing>,
  file: string,
  name: string
): Drawing {
  return (
    drawings.get(name) ??
    fail(file, `there is no drawing \`${name}\` in vault/drawings`)
  );
}

/** One line of the body: a heading, a paragraph line, a list item, a quotation, or a drawing. */
interface Node {
  kind: "h2" | "h3" | "p" | "li" | "quote" | "embed";
  /** The text, or for a drawing, its file name. */
  text: string;
}

/** Joins wrapped lines into paragraphs, as Markdown does. */
function nodesOf(body: string): Node[] {
  const nodes: Node[] = [];
  let fresh = true;
  for (const raw of body.split("\n")) {
    const line = raw.trimEnd();
    if (line === "") {
      fresh = true;
      continue;
    }
    const last = nodes.at(-1);
    const embed = line.match(/^!\[\[(.+)\]\]$/);
    if (line.startsWith("## ")) nodes.push({ kind: "h2", text: line.slice(3) });
    else if (line.startsWith("### "))
      nodes.push({ kind: "h3", text: line.slice(4) });
    else if (embed) nodes.push({ kind: "embed", text: embed[1] });
    else if (line.startsWith("- "))
      nodes.push({ kind: "li", text: line.slice(2) });
    else {
      const kind = line.startsWith("> ") ? "quote" : "p";
      const rest = kind === "quote" ? line.slice(2) : line;
      if (!fresh && last?.kind === kind) last.text += ` ${rest}`;
      else nodes.push({ kind, text: rest });
    }
    fresh = false;
  }
  return nodes;
}

/** `**label:** text`, as a point of a Gallery or an Exhibit. */
function labelled(text: string): Labelled | undefined {
  const match = text.match(/^\*\*(.+?):\*\* (.+)$/);
  return match ? { label: match[1], text: match[2] } : undefined;
}

function readEntries(
  file: string,
  heading: string,
  nodes: Node[],
  drawings: Map<string, Drawing>
): DrawingEntry[] {
  const entries: { heading?: string; drawing?: Drawing; points: Labelled[] }[] =
    [];
  for (const node of nodes) {
    const last = entries.at(-1);
    if (node.kind === "h3") entries.push({ heading: node.text, points: [] });
    else if (node.kind === "embed") {
      const drawing = drawingNamed(drawings, file, node.text);
      if (last && last.drawing === undefined) last.drawing = drawing;
      else entries.push({ drawing, points: [] });
    } else {
      const point = labelled(node.text);
      if (!point || !last || (node.kind !== "p" && node.kind !== "li"))
        fail(
          file,
          `"${node.text}" under "${heading}" is not a labelled point below a drawing`
        );
      last.points.push(point);
    }
  }
  if (entries.length === 0)
    fail(file, `the Drawing Scale "${heading}" has no drawing`);
  return entries.map(({ heading: entryHeading, drawing, points }) => {
    if (!drawing)
      fail(file, `an entry of the Drawing Scale "${heading}" has no drawing`);
    return entryHeading === undefined
      ? { drawing, points }
      : { heading: entryHeading, drawing, points };
  });
}

function readScale(
  file: string,
  heading: string,
  nodes: Node[],
  drawings: Map<string, Drawing>
): DrawingScale {
  const match = heading.match(/^(\S+) (.+)$/);
  const scale = match?.[1];
  if (!scale || !SCALES.includes(scale))
    fail(
      file,
      `"${scale ?? heading}" is not a known Drawing Scale; use ${SCALES.join(", ")}`
    );
  const [, name, subtitle] = match![2].match(/^(.+?)(?: · (.+))?$/)!;
  const english = nodes[0];
  if (english?.kind !== "p")
    fail(
      file,
      `the Drawing Scale "${heading}" needs its English name on the line below it`
    );
  return {
    scale: scale as DrawingScale["scale"],
    name,
    ...(subtitle ? { subtitle } : {}),
    english: english.text,
    entries: readEntries(file, heading, nodes.slice(1), drawings),
  };
}

function readExhibits(
  file: string,
  workId: string,
  nodes: Node[],
  isSample: boolean
): Exhibit[] {
  const drafts: {
    name: string;
    title?: BilingualString;
    paragraphs: string[];
    points: Labelled[];
  }[] = [];
  for (const node of nodes) {
    const draft = drafts.at(-1);
    if (node.kind === "h3")
      drafts.push({ name: node.text, paragraphs: [], points: [] });
    else if (!draft)
      fail(file, `"${node.text}" in 전시물 is not under an Exhibit's heading`);
    else if (
      node.kind === "p" &&
      draft.title === undefined &&
      node.text.startsWith("title: ")
    ) {
      const split = node.text.slice("title: ".length).split(" | ");
      if (split.length !== 2)
        fail(
          file,
          `the title of the Exhibit "${draft.name}" must be written as \`title: 한국어 | English\``
        );
      draft.title = { ko: split[0], en: split[1] };
    } else if (node.kind === "p" || node.kind === "li") {
      const point = labelled(node.text);
      if (point) draft.points.push(point);
      else if (node.kind === "p") draft.paragraphs.push(node.text);
      else
        fail(
          file,
          `"${node.text}" in the Exhibit "${draft.name}" is not a labelled point`
        );
    } else
      fail(
        file,
        `the Exhibit "${draft.name}" has an unexpected line "${node.text}"`
      );
  }
  return drafts.map(({ name, title, paragraphs, points }, i) => {
    if (!title) fail(file, `the Exhibit "${name}" has no \`title:\` line`);
    return {
      id: `${workId}-${i + 1}`,
      name,
      title,
      isSample,
      ...(paragraphs.length ? { paragraphs } : {}),
      ...(points.length ? { points } : {}),
    };
  });
}

/** Reads the body of a file: its headings become sections, Drawing Scales, links and Exhibits. */
function readBody(
  file: string,
  workId: string,
  nodes: Node[],
  isSample: boolean,
  drawings: Map<string, Drawing>
): { blocks: Block[]; exhibits: Exhibit[] } {
  if (nodes.length && nodes[0].kind !== "h2")
    fail(file, "the text starts before the first heading");
  const blocks: Block[] = [];
  let exhibits: Exhibit[] = [];
  for (let i = 0; i < nodes.length; ) {
    const head = nodes[i];
    let end = i + 1;
    while (end < nodes.length && nodes[end].kind !== "h2") end++;
    const group = nodes.slice(i + 1, end);
    i = end;
    if (head.kind !== "h2") fail(file, `"${head.text}" is not under a heading`);
    if (head.text === "전시물")
      exhibits = readExhibits(file, workId, group, isSample);
    else if (/^\d+:\d+/.test(head.text)) {
      const scale = readScale(file, head.text, group, drawings);
      const last = blocks.at(-1);
      if (last?.kind === "scales") last.scales.push(scale);
      else blocks.push({ kind: "scales", scales: [scale] });
    } else blocks.push(readSection(file, head.text, group));
  }
  return { blocks, exhibits };
}

function readSection(file: string, heading: string, nodes: Node[]): Block {
  const paragraphs: string[] = [];
  const items: string[] = [];
  const links: { label: string; href: string }[] = [];
  let quotation: string | undefined;
  for (const node of nodes) {
    if (node.kind === "p") paragraphs.push(node.text);
    else if (node.kind === "li") {
      const link = node.text.match(/^\[(.+?)\]\((.+)\)$/);
      if (link) links.push({ label: link[1], href: link[2] });
      else items.push(node.text);
    } else if (node.kind === "quote") quotation = node.text;
    else
      fail(
        file,
        `"${heading}" holds a ${node.kind === "embed" ? "drawing" : "heading"} outside a Drawing Scale`
      );
  }
  if (links.length > 0) {
    if (paragraphs.length || items.length || quotation)
      fail(file, `"${heading}" mixes links with other text`);
    return { kind: "links", heading, links };
  }
  return {
    kind: "section",
    heading,
    paragraphs,
    ...(items.length ? { items } : {}),
    ...(quotation ? { quotation } : {}),
  };
}

/** Reads a Work's file, or the Machine Room's. */
function readTopic(
  id: string,
  drawings: Map<string, Drawing>
): { topic: Topic; front: Fields } {
  const file = `${id}.md`;
  if (!/^[a-z0-9-]+$/.test(id))
    fail(
      "exhibition.md",
      `"${id}" cannot be a file name; use lower-case letters, digits and hyphens`
    );
  if (!existsSync(path.join(VAULT, file)))
    fail(file, "the Work is listed in exhibition.md, but there is no file for it");
  const { front, body } = readFile(file);
  const isSample = front.flag("sample");
  const mainDrawing = front.optionalText("mainDrawing");
  const { blocks, exhibits } = readBody(
    file,
    id,
    nodesOf(body),
    isSample,
    drawings
  );
  const topic: Topic = {
    id,
    title: { ko: front.text("ko"), en: front.text("en") },
    description: front.text("description"),
    body: blocks,
    exhibits,
    isSample,
  };
  const summary = front.optionalText("summary");
  if (summary) topic.summary = summary;
  if (front.has("keyFigure")) {
    const keyFigure = front.object("keyFigure");
    topic.keyFigure = {
      value: keyFigure.text("value"),
      lines: keyFigure.texts("lines"),
    };
  }
  if (mainDrawing)
    topic.mainDrawing = drawingNamed(drawings, file, mainDrawing);
  return { topic, front };
}

function readContent(): Content {
  const exhibitionFile = "exhibition.md";
  const { front: e } = readFile(exhibitionFile);
  const drawings = loadDrawings();
  const floor = e.object("floorPlan");
  const rooms = floor.object("rooms");
  const exit = e.object("exit");
  const labels = exit.object("labels");

  const mainWorks = e.texts("mainWorks").map((id, i) => {
    const { topic, front } = readTopic(id, drawings);
    return {
      ...topic,
      kind: "main" as const,
      accent: ACCENTS[i % ACCENTS.length],
      room: front.text("room"),
    };
  });
  const subWorks = e.texts("subWorks").map((id) => {
    const { topic } = readTopic(id, drawings);
    return { ...topic, kind: "sub" as const };
  });
  const { topic: machineRoom } = readTopic(e.text("machineRoom"), drawings);

  return {
    site: {
      title: e.text("siteTitle"),
      description: e.text("siteDescription"),
    },
    floorPlan: {
      name: floor.text("name"),
      title: floor.text("title"),
      description: floor.text("description"),
      rooms: {
        entrance: rooms.text("entrance"),
        subWorks: rooms.text("subWorks"),
        exit: rooms.text("exit"),
      },
    },
    exit: {
      title: exit.text("title"),
      description: exit.text("description"),
      farewell: exit.text("farewell"),
      designer: exit.text("designer"),
      tools: exit.text("tools"),
      typefaces: exit.text("typefaces"),
      labels: {
        seen: labels.text("seen"),
        shown: labels.text("shown"),
        design: labels.text("design"),
        tools: labels.text("tools"),
        fonts: labels.text("fonts"),
        contacts: labels.text("contacts"),
      },
      contacts: exit.list("contacts").map((c) => ({
        label: c.text("label"),
        href: c.text("href"),
      })),
    },
    mainWorks,
    subWorks,
    machineRoom,
  };
}
