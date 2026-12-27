import { BilingualString } from "@/types";

/** A detail shown in a room, which opens as a card. It can be about anything, so every part but the name is optional. */
export interface Exhibit {
  /** Unique among all Exhibits. */
  id: string;
  name: BilingualString;
  /** True while the content is a sample, which the card then says. */
  isSample: boolean;
  /** A screen or drawing. The picture is a sample drawing until there is a real one. */
  figure?: { caption: string };
  paragraphs?: string[];
  facts?: { label: string; value: string }[];
}

/** Something with a page of its own: a Work, or the subject of the Machine Room. */
export interface Topic {
  id: string;
  title: BilingualString;
  /** One sentence for search results and shared links. */
  description: string;
  sections: { heading: string; paragraphs: string[]; quotation?: string }[];
  /** What stands around it in its room. */
  exhibits: Exhibit[];
  /** True while the text is a sample, which the page then says. */
  isSample: boolean;
  /** The colour of its Gallery, for a Main Work. */
  accent?: Accent;
}

/** An accent of the palette. `globals.css` gives each its colours. */
type Accent = "blue" | "orange" | "lime";

export interface MainWork extends Topic {
  kind: "main";
  accent: Accent;
}

export interface SubWork extends Topic {
  kind: "sub";
}

export type Work = MainWork | SubWork;

const sample =
  "이 문단은 글의 길이와 읽기 편한 정도를 확인하려고 넣은 견본입니다. 실제 전시에서는 이 자리에 설명이 들어갑니다.";

/** Holds the place of text that is still to be written. */
const sampleText = {
  isSample: true,
  exhibits: [],
  sections: [
    {
      heading: "문제",
      paragraphs: ["여기에 다룬 문제를 씁니다.", sample, sample],
    },
    {
      heading: "결과",
      paragraphs: ["여기에 확인된 결과를 씁니다.", sample, sample],
    },
    {
      heading: "맡은 역할",
      paragraphs: ["여기에 담당한 일을 씁니다.", sample, sample],
    },
  ],
};

const [sampleProblem, ...otherSampleSections] = sampleText.sections;

/** Main Works are in the order of the route. */
export const works: readonly Work[] = [
  {
    id: "stockspoon",
    kind: "main",
    accent: "blue",
    title: { ko: "스톡스푼", en: "StockSpoon" },
    description: "유세헌 포트폴리오 전시의 작품, 스톡스푼(StockSpoon) 페이지",
    ...sampleText,
    sections: [
      {
        ...sampleProblem,
        quotation: "“여기에 인용문이 들어갑니다. 이 문장도 견본입니다.”",
      },
      ...otherSampleSections,
    ],
    exhibits: [
      {
        id: "stockspoon-team",
        name: { ko: "팀", en: "Team" },
        isSample: true,
        paragraphs: ["여기에 함께 만든 사람들을 소개합니다."],
        facts: [
          { label: "인원", value: "여기에 팀의 인원을 씁니다." },
          { label: "기간", value: "여기에 함께한 기간을 씁니다." },
        ],
      },
      {
        id: "stockspoon-role",
        name: { ko: "역할", en: "Role" },
        isSample: true,
        paragraphs: [
          "여기에 맡은 역할을 씁니다.",
          "여기에 그 역할로 한 일을 씁니다.",
        ],
      },
      {
        id: "stockspoon-technology",
        name: { ko: "기술", en: "Technology" },
        isSample: true,
        figure: { caption: "여기에 화면이나 그림의 설명을 씁니다." },
        paragraphs: ["여기에 사용한 기술과 고른 이유를 씁니다."],
      },
    ],
  },
  {
    id: "joobjoob",
    kind: "main",
    accent: "orange",
    title: { ko: "줍줍", en: "JoobJoob" },
    description: "유세헌 포트폴리오 전시의 작품, 줍줍(JoobJoob) 페이지",
    ...sampleText,
  },
  {
    id: "time-to-go",
    kind: "main",
    accent: "lime",
    title: { ko: "언제나가", en: "Time to go" },
    description: "유세헌 포트폴리오 전시의 작품, 언제나가(Time to go) 페이지",
    ...sampleText,
  },
  {
    id: "simjang",
    kind: "main",
    accent: "blue",
    title: { ko: "심장", en: "Simjang" },
    description: "유세헌 포트폴리오 전시의 작품, 심장(Simjang) 페이지",
    ...sampleText,
  },
  {
    id: "todok",
    kind: "main",
    accent: "orange",
    title: { ko: "Todok", en: "Todok" },
    description: "유세헌 포트폴리오 전시의 작품, Todok 페이지",
    ...sampleText,
  },
  {
    id: "dusk",
    kind: "sub",
    title: { ko: "DUSK", en: "DUSK" },
    description: "유세헌 포트폴리오 전시의 작품, DUSK 페이지",
    ...sampleText,
  },
  {
    id: "ping-pong",
    kind: "sub",
    title: { ko: "핑퐁", en: "Ping Pong" },
    description: "유세헌 포트폴리오 전시의 작품, 핑퐁(Ping Pong) 페이지",
    ...sampleText,
  },
  {
    id: "dr-trash",
    kind: "sub",
    title: { ko: "분리수거 박사님", en: "Dr. Trash" },
    description:
      "유세헌 포트폴리오 전시의 작품, 분리수거 박사님(Dr. Trash) 페이지",
    ...sampleText,
  },
  {
    id: "gifthub",
    kind: "sub",
    title: { ko: "기프트허브", en: "GiftHub" },
    description: "유세헌 포트폴리오 전시의 작품, 기프트허브(GiftHub) 페이지",
    ...sampleText,
  },
  {
    id: "f-it",
    kind: "sub",
    title: { ko: "핏", en: "F-IT" },
    description: "유세헌 포트폴리오 전시의 작품, 핏(F-IT) 페이지",
    ...sampleText,
  },
];

export const mainWorks = works.filter((work) => work.kind === "main");
export const subWorks = works.filter((work) => work.kind === "sub");

/** Shown in the Machine Room. It is not a Work, but it has a page like one. */
export const machineRoom: Topic = {
  id: "machine-room",
  title: { ko: "기계실", en: "Machine Room" },
  description:
    "유세헌 포트폴리오 전시에서 홈 서버와 보안 사고를 다루는 기계실 페이지",
  ...sampleText,
};

/** Everything with a page: rooms, the direct list, pages and their metadata all come from here. */
export const topics: readonly Topic[] = [...works, machineRoom];

export const topicPath = (id: Topic["id"]) =>
  id === machineRoom.id ? `/${id}` : `/works/${id}`;
