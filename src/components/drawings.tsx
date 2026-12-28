import type { DrawingKey } from "@/entities/work";
import { twcn } from "@/utilities";

/** Each drawing is an image with its own name, and its labels are plain text in the drawing. */
interface DrawingProps {
  label: string;
  /** Fills the frame it is in, on the floor plan. */
  fill?: boolean;
}

function Frame({
  label,
  width,
  height,
  fill,
  children,
}: DrawingProps & {
  width: number;
  height: number;
  children: React.ReactNode;
}) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      className={twcn(
        "block h-auto w-full fill-none stroke-line",
        fill && "size-full"
      )}
    >
      <rect width={width} height={height} className="fill-sheet stroke-none" />
      {children}
    </svg>
  );
}

function Box({
  x,
  y,
  width,
  height,
  text,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        className="fill-sheet stroke-line"
        strokeWidth="2"
      />
      {text && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 6}
          textAnchor="middle"
          className="fill-content stroke-none font-display text-[16px] font-bold"
        >
          {text}
        </text>
      )}
    </g>
  );
}

/** A line with a head at its end. */
function Arrow({
  from: [x1, y1],
  to: [x2, y2],
  dashed,
}: {
  from: [number, number];
  to: [number, number];
  dashed?: boolean;
}) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = (side: number) => {
    const a = angle + Math.PI + side * 0.45;
    return `${x2 + 10 * Math.cos(a)} ${y2 + 10 * Math.sin(a)}`;
  };
  return (
    <g className="stroke-line">
      <path
        d={`M${x1} ${y1}L${x2} ${y2}`}
        strokeWidth="2"
        strokeDasharray={dashed ? "6 6" : undefined}
      />
      <path
        d={`M${x2} ${y2}L${head(-1)}L${head(1)}Z`}
        className="fill-line stroke-none"
      />
    </g>
  );
}

/** The 1:1000 drawing, simplified, which stands for the Work on the floor plan. */
function SiteSketch({ label, fill }: DrawingProps) {
  return (
    <Frame label={label} width={200} height={110} fill={fill}>
      <Box x={70} y={8} width={60} height={24} />
      <Box x={70} y={44} width={60} height={24} />
      <Box x={6} y={82} width={52} height={22} />
      <Box x={74} y={82} width={52} height={22} />
      <Box x={142} y={82} width={52} height={22} />
      <Arrow from={[100, 32]} to={[100, 44]} />
      <Arrow from={[84, 68]} to={[36, 82]} />
      <Arrow from={[116, 68]} to={[168, 82]} />
      <Arrow from={[168, 104]} to={[100, 104]} />
      <Arrow from={[74, 93]} to={[58, 93]} />
    </Frame>
  );
}

/** 1:1000 site plan: the outside source, the service that shares it, and the two parts that split the work. */
function SitePlan({ label }: DrawingProps) {
  return (
    <Frame label={label} width={400} height={260}>
      <Box x={145} y={12} width={110} height={44} text="증권사 시세" />
      <Box x={145} y={92} width={110} height={44} text="시세 서버" />
      <Box x={20} y={190} width={110} height={44} text="백엔드" />
      <Box x={145} y={190} width={110} height={44} text="메시지 큐" />
      <Box x={270} y={190} width={110} height={44} text="AI 서버" />
      <Arrow from={[200, 56]} to={[200, 92]} />
      <Arrow from={[170, 136]} to={[90, 190]} />
      <Arrow from={[230, 136]} to={[310, 190]} />
      <Arrow from={[270, 212]} to={[256, 212]} />
      <Arrow from={[145, 212]} to={[131, 212]} />
    </Frame>
  );
}

/** 1:200: four sources are shaped into one result, which the AI reads only where it needs to. */
function Architecture({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={260}>
      {["뉴스", "공시", "기업", "시세"].map((text, i) => (
        <Box
          key={text}
          x={12}
          y={14 + i * 58}
          width={110}
          height={40}
          text={text}
        />
      ))}
      <Box x={170} y={94} width={120} height={50} text="정리·가공" />
      <Box x={330} y={94} width={130} height={50} text="AI" />
      <Box x={330} y={180} width={130} height={40} text="여러 전략" />
      {[34, 92, 150, 208].map((y) => (
        <Arrow key={y} from={[122, y]} to={[170, 119]} />
      ))}
      <Arrow from={[290, 119]} to={[330, 119]} />
      <Arrow from={[395, 144]} to={[395, 180]} />
    </Frame>
  );
}

/** 1:50, LLM and code: the LLM chooses what to look at, code calculates and checks before saving. */
function ModuleLlmCode({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={240}>
      <text
        x="12"
        y="28"
        className="fill-content stroke-none font-display text-[16px] font-bold"
      >
        LLM
      </text>
      <Box x={12} y={40} width={150} height={46} text="정보 선택" />
      <Box x={230} y={40} width={150} height={46} text="종목·비중" />
      <text
        x="12"
        y="146"
        className="fill-content stroke-none font-display text-[16px] font-bold"
      >
        코드
      </text>
      <Box x={12} y={158} width={130} height={46} text="지표 계산" />
      <Box x={170} y={158} width={110} height={46} text="검증" />
      <Box x={310} y={158} width={110} height={46} text="저장" />
      <Arrow from={[162, 63]} to={[230, 63]} />
      <Arrow from={[305, 86]} to={[225, 158]} />
      <Arrow from={[142, 181]} to={[170, 181]} />
      <Arrow from={[280, 181]} to={[310, 181]} />
    </Frame>
  );
}

/** 1:50, articles: similar articles become one group, one LLM call writes the relations, which the agent follows. */
function ModuleArticles({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={240}>
      {[30, 80, 130].map((y) => (
        <Box key={y} x={12} y={y} width={90} height={34} text="기사" />
      ))}
      <Box x={150} y={70} width={100} height={46} text="묶음" />
      <Box x={290} y={70} width={100} height={46} text="LLM 한 번" />
      <Box x={150} y={160} width={300} height={44} text="제목·요약·관계" />
      {[47, 97, 147].map((y) => (
        <Arrow key={y} from={[102, y]} to={[150, 93]} />
      ))}
      <Arrow from={[250, 93]} to={[290, 93]} />
      <Arrow from={[340, 116]} to={[300, 160]} />
      <circle cx="430" cy="98" r="22" className="fill-sheet" strokeWidth="2" />
      <text
        x="430"
        y="104"
        textAnchor="middle"
        className="fill-content stroke-none font-display text-[15px] font-bold"
      >
        기업
      </text>
      <Arrow from={[420, 120]} to={[400, 150]} dashed />
    </Frame>
  );
}

/** 1:50, evaluation: the clock holds the view at one moment, and the stored portfolio is replayed. */
function ModuleEvaluation({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={240}>
      <Box x={12} y={24} width={170} height={46} text="지금 다시 실행" />
      <path
        d="M12 24L182 70M182 24L12 70"
        className="stroke-line"
        strokeWidth="2"
      />
      <Box x={12} y={150} width={170} height={46} text="그 뒤에 나온 뉴스" />
      <Box x={230} y={24} width={110} height={46} text="시계" />
      <Box x={370} y={24} width={100} height={46} text="평가 환경" />
      <Arrow from={[182, 47]} to={[230, 47]} dashed />
      <Arrow from={[340, 47]} to={[370, 47]} />
      <Box
        x={230}
        y={150}
        width={240}
        height={46}
        text="저장된 포트폴리오 재생"
      />
      <Arrow from={[420, 70]} to={[360, 150]} />
    </Frame>
  );
}

/** 1:5, batched saves: per-stock commits become one sorted save. */
function ImplementationBatch({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={260}>
      <text
        x="12"
        y="22"
        className="fill-content stroke-none font-display text-[16px] font-bold"
      >
        종목별 저장
      </text>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Box
          key={i}
          x={12 + (i % 3) * 52}
          y={34 + Math.floor(i / 3) * 52}
          width={40}
          height={40}
        />
      ))}
      <Box x={200} y={100} width={120} height={46} text="시간순 정렬" />
      <Box x={370} y={100} width={100} height={46} text="한 번에 저장" />
      <Arrow from={[180, 123]} to={[200, 123]} />
      <Arrow from={[320, 123]} to={[370, 123]} />
    </Frame>
  );
}

/** 1:5, subscription: one shared subscription, fanned out to each visitor through a queue. */
function ImplementationSubscription({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={260}>
      <Box x={12} y={100} width={110} height={46} text="시세 서버" />
      <Box x={150} y={100} width={110} height={46} text="구독 하나" />
      <Box x={290} y={100} width={80} height={46} text="대기열" />
      {[30, 100, 170].map((y) => (
        <Box key={y} x={390} y={y} width={80} height={40} text="접속자" />
      ))}
      <Arrow from={[122, 123]} to={[150, 123]} />
      <Arrow from={[260, 123]} to={[290, 123]} />
      {[50, 120, 190].map((y) => (
        <Arrow key={y} from={[370, 123]} to={[390, y]} />
      ))}
    </Frame>
  );
}

/** 1:5, connection swap: the new connection opens and takes over before the old one closes. */
function ImplementationConnection({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={200}>
      <text
        x="12"
        y="34"
        className="fill-content stroke-none font-display text-[16px] font-bold"
      >
        옛 연결
      </text>
      <rect
        x="110"
        y="20"
        width="250"
        height="26"
        className="fill-sheet"
        strokeWidth="2"
      />
      <text
        x="12"
        y="92"
        className="fill-content stroke-none font-display text-[16px] font-bold"
      >
        새 연결
      </text>
      <rect
        x="180"
        y="78"
        width="280"
        height="26"
        className="fill-sheet"
        strokeWidth="2"
      />
      <path
        d="M240 60V78"
        className="stroke-line"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <path
        d="M360 20V104"
        className="stroke-line"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <text
        x="240"
        y="66"
        textAnchor="middle"
        className="fill-content-soft stroke-none font-display text-[15px]"
      >
        먼저 열기
      </text>
      <text
        x="360"
        y="130"
        textAnchor="middle"
        className="fill-content-soft stroke-none font-display text-[15px]"
      >
        옛 연결 닫기
      </text>
    </Frame>
  );
}

/** The drawing of each key, drawn in the site's vocabulary. */
export const drawings: Record<
  DrawingKey,
  (props: DrawingProps) => React.ReactElement
> = {
  "site-sketch": SiteSketch,
  "site-plan": SitePlan,
  architecture: Architecture,
  "module-llm-code": ModuleLlmCode,
  "module-articles": ModuleArticles,
  "module-evaluation": ModuleEvaluation,
  "implementation-batch": ImplementationBatch,
  "implementation-subscription": ImplementationSubscription,
  "implementation-connection": ImplementationConnection,
};
