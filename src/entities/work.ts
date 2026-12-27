import { BilingualString } from "@/types";

/** A detail shown in a room, which opens as a card. It can be about anything, so every part but the name is optional. */
export interface Exhibit {
  /** Unique among the Exhibits of all Works. */
  id: string;
  name: BilingualString;
  /** True while the content is a sample, which the card then says. */
  isSample: boolean;
  /** A screen or drawing. The picture is a sample drawing until there is a real one. */
  figure?: { caption: string };
  paragraphs?: string[];
  facts?: { label: string; value: string }[];
}

export interface Work {
  /** Also the last part of the page address, `/works/<id>`. */
  id: string;
  title: BilingualString;
  /** One sentence for search results and shared links. */
  description: string;
  sections: { heading: string; paragraphs: string[] }[];
  /** What stands around the Work in its Gallery. */
  exhibits: Exhibit[];
  /** True while the text is a sample, which the page then says. */
  isSample: boolean;
}

const sample =
  "이 문단은 글의 길이와 읽기 편한 정도를 확인하려고 넣은 견본입니다. 실제 전시에서는 이 자리에 작품에 대한 설명이 들어갑니다.";

export const works: readonly Work[] = [
  {
    id: "stockspoon",
    title: { ko: "스톡스푼", en: "Stockspoon" },
    description: "유세헌 포트폴리오 전시의 작품, 스톡스푼(Stockspoon) 페이지",
    isSample: true,
    sections: [
      {
        heading: "문제",
        paragraphs: ["여기에 이 작품이 다룬 문제를 씁니다.", sample, sample],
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
];

export const workPath = (id: Work["id"]) => `/works/${id}`;
