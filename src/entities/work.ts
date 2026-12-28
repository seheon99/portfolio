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

/** The drawings in the site's vocabulary. Each one is drawn in `components/drawings`. */
export type DrawingKey =
  | "site-sketch"
  | "site-plan"
  | "architecture"
  | "module-llm-code"
  | "module-articles"
  | "module-evaluation"
  | "implementation-batch"
  | "implementation-subscription"
  | "implementation-connection";

/** One drawing with its own heading and text, inside a Drawing Scale. */
export interface DrawingEntry {
  /** Its own heading. A scale with one entry leaves it out. */
  heading?: string;
  drawing: DrawingKey;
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
  mainDrawing?: DrawingKey;
  body: Block[];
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
  body: [
    {
      kind: "section",
      heading: "문제",
      paragraphs: ["여기에 다룬 문제를 씁니다.", sample, sample],
    },
    {
      kind: "section",
      heading: "결과",
      paragraphs: ["여기에 확인된 결과를 씁니다.", sample, sample],
    },
    {
      kind: "section",
      heading: "맡은 역할",
      paragraphs: ["여기에 담당한 일을 씁니다.", sample, sample],
    },
  ],
} satisfies Pick<Topic, "isSample" | "exhibits" | "body">;

const stockspoonSite: DrawingEntry = {
  drawing: "site-plan",
  points: [
    {
      label: "고민",
      text: "백엔드와 AI 서버가 증권사 시세를 각자 불러왔습니다. 호출은 초당 5회로 제한되어 있어 한도를 넘기기 쉬웠습니다.",
    },
    {
      label: "판단",
      text: "외부 시세는 시세 서버 한 곳에서만 받아 나눠주기로 했습니다. 계좌와 주문은 백엔드가, 정보 가공과 투자 판단은 AI 서버가 맡습니다. AI의 주문은 메시지 큐로만 전달해, 틀릴 수 있는 판단이 계좌를 직접 바꾸지 못하게 했습니다.",
    },
  ],
};

/** Main Works are in the order of the route. */
export const works: readonly Work[] = [
  {
    id: "stockspoon",
    kind: "main",
    accent: "blue",
    title: { ko: "스톡스푼", en: "StockSpoon" },
    description: "AI와의 모의투자 대결로 매매 판단을 연습하는 서비스",
    summary: "AI와의 모의투자 대결로 매매 판단을 연습하는 서비스",
    keyFigure: {
      value: "−97.2%",
      lines: ["시세 DB의 CPU 사용 시간", "(로컬 시험, 153.8초 → 4.3초)"],
    },
    mainDrawing: "site-sketch",
    isSample: false,
    body: [
      {
        kind: "section",
        heading: "문제",
        paragraphs: [
          "투자가 처음이면 돈을 잃을까 두렵습니다. 막상 시작해도 무엇을 보고 사고팔지 알기 어렵고, 모의투자에서는 수익률만 남아 왜 그런 결과가 나왔는지 배우기 힘듭니다. 하락장에서는 잘 판단해도 손실이 나니 흥미도 금방 식습니다.",
        ],
      },
      {
        kind: "section",
        heading: "결과",
        paragraphs: [
          "실제 시세로 움직이는 가상 계좌에서 AI와 같은 조건으로 겨루게 했습니다. 하락장에서도 비교할 상대가 있고, AI가 주문마다 남긴 근거를 내 판단과 견줘볼 수 있습니다.",
          "AI는 수익을 대신 내주는 전문가가 아니라, 내 판단을 비춰볼 대결 상대입니다.",
        ],
        items: [
          "카카오테크 부트캠프 최종 프로젝트 최우수상",
          "사용자 107명, 의견 28건",
          "시세 DB의 CPU 사용 시간 97.2% 감소 (로컬 시험)",
          "부하 시험이 끝난 뒤 시세 서버에 남는 메모리 1,118 → 213 MiB",
        ],
      },
      {
        kind: "scales",
        scales: [
          {
            scale: "1:1000",
            name: "배치도",
            subtitle: "책임을 나눈 서비스",
            english: "Site plan",
            entries: [stockspoonSite],
          },
          {
            scale: "1:200",
            name: "아키텍처",
            subtitle: "정보에서 판단까지",
            english: "Architecture",
            entries: [
              {
                drawing: "architecture",
                points: [
                  {
                    label: "고민",
                    text: "같은 사건을 여러 언론사가 반복해서 보도하고, 공시는 길이와 형식이 제각각이었습니다. 이 정보를 모두 AI에게 넣을 수는 없었습니다.",
                  },
                  {
                    label: "판단",
                    text: "수집하고 가공하는 일을 투자 판단에서 떼어냈습니다. 뉴스, 공시, 기업, 시세를 미리 정리해 두면 AI가 필요한 것만 찾아봅니다. 한 번 가공한 정보는 여러 전략이 함께 씁니다.",
                  },
                ],
              },
            ],
          },
          {
            scale: "1:50",
            name: "모듈 상세",
            english: "Module detail",
            entries: [
              {
                heading: "추론은 LLM, 계산은 코드",
                drawing: "module-llm-code",
                points: [
                  {
                    label: "고민",
                    text: "처음에는 분석가, 연구원, 트레이더 역할을 맡은 여러 AI가 토론하게 했습니다. 한 종목에 추론이 15번 필요해서 KOSPI 200 전체를 보려면 한 회차에 약 3,000번을 호출해야 했습니다. 단계를 거칠수록 원본 데이터는 줄고 AI의 주장만 늘었습니다.",
                  },
                  {
                    label: "판단",
                    text: "정답이 하나로 정해지는 일은 코드가, 해석과 선택이 필요한 일은 LLM이 맡도록 다시 나눴습니다. 기술 지표는 코드가 계산해 같은 시세에서 늘 같은 결과를 냅니다. LLM은 어떤 정보를 더 볼지 고르고 종목과 비중을 정합니다. 그 결과도 코드의 검증을 통과해야만 저장됩니다.",
                  },
                ],
              },
              {
                heading: "기사에서 지식 그래프까지",
                drawing: "module-articles",
                points: [
                  {
                    label: "고민",
                    text: "기사를 한 건씩 AI에게 읽히면 같은 사건을 여러 번 읽게 됩니다. 어떤 기업과 사건이 서로 이어지는지도 알기 어렵습니다.",
                  },
                  {
                    label: "판단",
                    text: "내용이 비슷한 기사를 먼저 한 묶음으로 모았습니다. 그런 다음 묶음마다 LLM을 한 번만 호출해 제목, 요약, 기업과 사건의 관계를 함께 뽑습니다. 투자 에이전트는 이 관계를 따라가며 필요한 뉴스를 찾습니다.",
                  },
                ],
              },
              {
                heading: "미래를 볼 수 없는 평가 환경",
                drawing: "module-evaluation",
                points: [
                  {
                    label: "고민",
                    text: "AI의 과거 판단을 평가하려고 지금 다시 실행하면, 그 뒤에 나온 뉴스가 섞입니다. 미래를 미리 보고 투자한 셈이 되어 결과를 믿을 수 없습니다.",
                  },
                  {
                    label: "판단",
                    text: "평가 환경에 시계를 두고, 모든 정보 서버가 그 시각까지의 뉴스, 공시, 시세만 내놓게 했습니다. 실제 서비스의 판단은 AI를 다시 실행하지 않고, 당시 저장된 포트폴리오를 그 시각에 그대로 재생해 평가합니다.",
                  },
                ],
              },
            ],
          },
          {
            scale: "1:5",
            name: "구현 상세",
            subtitle: "문제를 푼 기록",
            english: "Implementation detail",
            entries: [
              {
                heading: "시세 DB의 CPU 과부하",
                drawing: "implementation-batch",
                points: [
                  {
                    label: "문제",
                    text: "운영 서버의 CPU 경고를 따라가 보니, 시세 DB가 실제 데이터보다 훨씬 많은 양을 디스크에 쓰고 있었습니다.",
                  },
                  {
                    label: "판단",
                    text: "원인 후보 두 가지를 나눠 시험했습니다. 데이터를 중복해서 넣는 문제는 고쳐도 CPU 사용 시간이 1.5%만 줄었습니다. 진짜 원인은 종목마다 따로 저장(커밋)하는 방식이었습니다.",
                  },
                  {
                    label: "실행",
                    text: "모든 종목을 모아 시간순으로 정렬한 뒤 한 번에 저장했습니다.",
                  },
                  {
                    label: "검증",
                    text: "200종목을 두 번 수집하는 동안 커밋이 400번에서 2번으로 줄었습니다. CPU 사용 시간은 로컬 시험에서 97.2% 줄었고, 운영 서버 전체의 장중 평균 CPU 사용률은 56.77%에서 22.89%로 내려갔습니다.",
                  },
                  {
                    label: "감수한 것",
                    text: "먼저 수집한 종목은 저장이 평균 약 25초, 최대 약 50초 늦어집니다. 실시간 시세는 다른 경로로 제공하므로 영향이 없습니다.",
                  },
                ],
              },
              {
                heading: "서비스 흐름에 맞춘 구독 연결",
                drawing: "implementation-subscription",
                points: [
                  {
                    label: "문제",
                    text: "부하 시험이 끝나 접속자가 없는데도 시세 서버에 연결 802개가 남았고, 메모리는 1,118 MiB였습니다. 버그는 아니었습니다. 라이브러리는 다시 쓸 때를 대비해 연결을 보관하도록 만들어져 있습니다.",
                  },
                  {
                    label: "판단",
                    text: "스톡스푼은 오전에 접속이 몰렸다가 줄고, 오후에 한 번 더 몰렸다가 줄어듭니다. 이런 흐름에서는 피크에 맞춰 늘어난 연결을 계속 보관할 필요가 없습니다. 접속마다 구독 연결을 하나씩 두는 설계가 서비스에 맞지 않는다고 보고, 라이브러리를 쓰는 방식을 바꾸기로 했습니다.",
                  },
                  {
                    label: "실행",
                    text: "서버가 구독 하나를 공유하고, 받은 시세를 각 접속자에게 나눠주게 했습니다. 느린 접속자가 메모리를 끝없이 쓰지 못하도록 대기열도 256개로 제한했습니다.",
                  },
                  {
                    label: "검증",
                    text: "같은 부하 뒤에 남는 연결은 802개에서 4개로, 메모리는 213 MiB로 줄었습니다. 서버 하나가 2,000명까지 연결을 유지했지만 응답이 느려져, 1,000명을 기준으로 정했습니다.",
                  },
                ],
              },
              {
                heading: "12시간마다 끊기던 시세 연결",
                drawing: "implementation-connection",
                points: [
                  {
                    label: "문제",
                    text: "1,000명이 접속한 부하 시험에서 연결은 유지됐는데 시세 전달 177건이 빠졌습니다. 빠진 시각이 저장소의 연결 인증이 만료된 시각과 같았습니다.",
                  },
                  {
                    label: "판단",
                    text: "인증은 12시간이 지나면 만료되고, 라이브러리는 연결이 끊긴 뒤에야 다시 연결합니다. 쓰던 연결을 다시 인증하는 방법은 시세를 읽는 작업과 같은 연결을 두고 부딪칩니다. 그래서 새 연결로 갈아타는 방법을 골랐습니다.",
                  },
                  {
                    label: "실행",
                    text: "11시간마다 새 연결을 먼저 열고, 시세를 받을 준비가 되면 옛 연결을 닫습니다. 새 연결에 실패하면 옛 연결을 유지하고 60초 뒤에 다시 시도합니다.",
                  },
                  {
                    label: "감수한 것",
                    text: "바꾸는 순간 같은 시세가 두 번 갈 수 있습니다. 늘 최신 값을 통째로 보내는 방식이라 화면에는 영향이 없습니다.",
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        kind: "section",
        heading: "돌아보기",
        paragraphs: [
          "2026년 10월 2일부터 11월 12일까지의 시장으로 다시 평가했을 때, AI 포트폴리오는 24.74% 하락했습니다. 같은 기간 KOSPI 200 종목에 똑같이 나눠 투자했다면 11.60% 하락했을 것입니다. 한 번의 하락장과 여섯 번의 매매 결정만으로 AI의 실력을 말할 수는 없습니다. 다만 최근 뉴스에 끌려 이미 오른 종목을 뒤늦게 사는 모습이 보였습니다.",
          "사용자가 실제로 더 잘 판단하게 되었는지는 측정하지 못했습니다. 다음에는 판단을 만드는 시스템과 함께, 그 판단이 좋은지 평가하는 환경을 먼저 설계하려 합니다.",
        ],
        quotation:
          "문제에 맞는 기술을 고르는 데서 나아가, 정보 환경이 만드는 행동과 기술 선택의 타당성을 검증할 수 있는 시스템을 설계합니다.",
      },
      {
        kind: "links",
        heading: "링크",
        links: [
          { label: "서비스", href: "https://stock-spoon.com" },
          {
            label: "팀 위키",
            href: "https://github.com/100-hours-a-week/KTB4-11th-wiki/wiki",
          },
          {
            label: "AI 서버 (담당)",
            href: "https://github.com/100-hours-a-week/KTB4-11th-AI",
          },
          {
            label: "백엔드",
            href: "https://github.com/100-hours-a-week/KTB4-11th-BE",
          },
          {
            label: "프론트엔드",
            href: "https://github.com/100-hours-a-week/KTB4-11th-FE",
          },
          {
            label: "클라우드",
            href: "https://github.com/100-hours-a-week/KTB4-11th-Cloud",
          },
        ],
      },
    ],
    exhibits: [
      {
        id: "stockspoon-team",
        name: "팀·역할·기술",
        title: { ko: "팀, 역할, 기술", en: "Team, role and technology" },
        isSample: false,
        points: [
          {
            label: "팀",
            text: "6명이 2026년 8월부터 11월까지 만들었습니다. 카카오테크 부트캠프 최종 프로젝트에서 최우수상을 받았습니다.",
          },
          {
            label: "역할",
            text: "팀장으로 기술 의사결정을 이끌었습니다. AI 서버의 구조, 투자 에이전트, 시장 데이터를 맡고 성능을 개선했습니다.",
          },
          {
            label: "기술",
            text: "Python, FastAPI, LangChain, PostgreSQL, QuestDB, Valkey, AWS SQS, vLLM",
          },
        ],
      },
      {
        id: "stockspoon-storage",
        name: "시세 저장",
        title: {
          ko: "트러블슈팅 · 400번의 저장을 2번으로",
          en: "Troubleshooting",
        },
        isSample: false,
        paragraphs: [
          "시세 DB의 CPU가 치솟은 원인은 종목마다 따로 저장(커밋)하는 방식이었습니다. 저장할 때마다 그날의 데이터를 통째로 다시 쓰고 있었습니다. 모든 종목을 모아 한 번에 저장하자 로컬 시험에서 CPU 사용 시간이 153.8초에서 4.3초로 줄었습니다.",
        ],
      },
      {
        id: "stockspoon-subscription",
        name: "구독 연결",
        title: {
          ko: "세부 구현 · 서비스 흐름에 맞춘 구독 연결",
          en: "Implementation detail",
        },
        isSample: false,
        paragraphs: [
          "라이브러리는 다시 쓸 때를 대비해 연결을 보관합니다. 하지만 접속이 오전과 오후에 몰렸다가 줄어드는 스톡스푼에서는, 피크가 지나면 보관한 연결 대부분이 쓰이지 않았습니다. 접속마다 연결을 두는 대신 서버가 구독 하나를 공유하도록 바꾸자, 같은 부하 뒤에 남는 연결이 802개에서 4개로 줄었습니다.",
        ],
      },
      {
        id: "stockspoon-reconnect",
        name: "연결 교체",
        title: {
          ko: "트러블슈팅 · 12시간마다 끊기던 시세 연결",
          en: "Troubleshooting",
        },
        isSample: false,
        paragraphs: [
          "부하 시험에서 시세 전달 177건이 빠졌습니다. 연결 인증이 12시간마다 만료되어, 다시 연결하는 짧은 사이의 시세를 놓치고 있었습니다. 만료되기 전에 새 연결을 먼저 열고 옛 연결을 닫도록 바꿨습니다.",
        ],
      },
      {
        id: "stockspoon-llm-code",
        name: "LLM과 코드",
        title: {
          ko: "세부 구현 · 추론은 LLM, 계산은 코드",
          en: "Implementation detail",
        },
        isSample: false,
        paragraphs: [
          "기술 지표처럼 정답이 정해진 계산은 코드가 합니다. LLM은 어떤 정보를 더 볼지 고르고 종목과 비중을 정합니다. 그 결과도 코드의 검증을 통과해야만 저장됩니다.",
        ],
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
