import { BilingualString } from "@/types";

export interface Work {
  /** Also the last part of the page address, `/works/<id>`. */
  id: string;
  title: BilingualString;
  /** One sentence for search results and shared links. */
  description: string;
  sections: { heading: string; paragraphs: string[]; quotation?: string }[];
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
        quotation: "“여기에 인용문이 들어갑니다. 이 문장도 견본입니다.”",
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
  },
];

export const workPath = (id: Work["id"]) => `/works/${id}`;
