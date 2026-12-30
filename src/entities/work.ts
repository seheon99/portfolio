import { BilingualString } from "@/types";

/** Text with a bold label in front, such as 고민 or 판단. */
export interface Labelled {
  label: string;
  text: string;
}

/** A detail shown in a room, which opens as a card. */
export interface Exhibit {
  /** Unique among all Exhibits. */
  id: string;
  /** The short name on the floor plan and in the direct list. */
  name: string;
  /** The heading of the card, in Korean and English. */
  title: BilingualString;
  /** True while the content is a sample, which the card then says. */
  isSample: boolean;
  paragraphs?: string[];
  points?: Labelled[];
}

/** A drawing from the vault: the SVG inside its root element, to be drawn in place. */
export interface Drawing {
  /** The file name in the vault, such as `site-plan.svg`. */
  name: string;
  viewBox: string;
  /** The markup inside the `<svg>` element. */
  body: string;
}

/** One drawing with its own heading and text, inside a Drawing Scale. */
export interface DrawingEntry {
  /** Its own heading. A scale with one entry leaves it out. */
  heading?: string;
  drawing: Drawing;
  points: Labelled[];
}

/** A level of detail on a Main Work's page, which can hold several entries. */
export interface DrawingScale {
  scale: "1:1000" | "1:200" | "1:50" | "1:5";
  /** The name in Korean, such as 배치도. */
  name: string;
  /** Whatever follows the name after a dot in the heading. */
  subtitle?: string;
  /** The English name of the level, from the glossary. */
  english: string;
  entries: DrawingEntry[];
}

/** A block of the page, in order. */
export type Block =
  | {
      kind: "section";
      heading: string;
      paragraphs: string[];
      items?: string[];
      quotation?: string;
    }
  | { kind: "scales"; scales: DrawingScale[] }
  | {
      kind: "links";
      heading: string;
      links: { label: string; href: string }[];
    };

/** An accent of the palette. `globals.css` gives each its colours. */
export type Accent = "blue" | "orange" | "lime";

/** Something with a page of its own: a Work, or the subject of the Machine Room. */
export interface Topic {
  id: string;
  title: BilingualString;
  /** One sentence for search results and shared links. */
  description: string;
  /** The one-line summary shown in the Gallery. */
  summary?: string;
  /** The key figure of a Main Work, shown in its Gallery. */
  keyFigure?: { value: string; lines: string[] };
  /** The drawing on the floor plan, when it has its own. Otherwise a sample drawing stands in. */
  mainDrawing?: Drawing;
  body: Block[];
  /** What stands around it in its room. */
  exhibits: Exhibit[];
  /** True while the text is a sample, which the page then says. */
  isSample: boolean;
  /** The colour of its Gallery, for a Main Work. */
  accent?: Accent;
}

export interface MainWork extends Topic {
  kind: "main";
  accent: Accent;
  /** The name of its Gallery, on the floor plan. */
  room: string;
}

export interface SubWork extends Topic {
  kind: "sub";
}

export type Work = MainWork | SubWork;

/** The address of a Work, or of a topic that is not a Work, such as the Machine Room. */
export const topicPath = (topic: Topic) =>
  "kind" in topic ? `/works/${topic.id}` : `/${topic.id}`;
