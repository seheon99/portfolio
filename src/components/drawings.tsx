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

/** A label in the drawing. */
function Text({
  x,
  y,
  anchor = "middle",
  children,
}: {
  x: number;
  y: number;
  anchor?: "start" | "middle";
  children: string;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      className="fill-content stroke-none font-display text-[16px] font-bold"
    >
      {children}
    </text>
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
        <Text x={x + width / 2} y={y + height / 2 + 6}>
          {text}
        </Text>
      )}
    </g>
  );
}

/** A circle with a label, for a node of a graph. */
function Node({ cx, cy, text }: { cx: number; cy: number; text: string }) {
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={24}
        className="fill-sheet stroke-line"
        strokeWidth="2"
      />
      <Text x={cx} y={cy + 5}>
        {text}
      </Text>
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

/** A plain line, for a link that has no direction. */
function Edge({
  from: [x1, y1],
  to: [x2, y2],
}: {
  from: [number, number];
  to: [number, number];
}) {
  return (
    <path
      d={`M${x1} ${y1}L${x2} ${y2}`}
      className="stroke-line"
      strokeWidth="2"
    />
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
      <Arrow from={[142, 93]} to={[126, 93]} />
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
  const sources = ["뉴스", "공시", "기업", "시세"];
  const strategies = [40, 100, 160];
  return (
    <Frame label={label} width={480} height={260}>
      {sources.map((text, i) => (
        <Box
          key={text}
          x={12}
          y={30 + i * 58}
          width={110}
          height={40}
          text={text}
        />
      ))}
      <Box x={180} y={100} width={120} height={50} text="정리·가공" />
      {sources.map((_, i) => (
        <Arrow key={i} from={[122, 50 + i * 58]} to={[180, 125]} />
      ))}
      <Text x={410} y={28}>
        여러 전략
      </Text>
      {strategies.map((y) => (
        <Box key={y} x={350} y={y} width={120} height={40} text="전략" />
      ))}
      {strategies.map((y) => (
        <Arrow key={y} from={[300, 125]} to={[350, y + 20]} />
      ))}
      <Box x={180} y={196} width={120} height={40} text="AI" />
      <Arrow from={[240, 196]} to={[240, 150]} dashed />
      <Text x={250} y={186} anchor="start">
        필요한 것만
      </Text>
    </Frame>
  );
}

/** 1:50, LLM and code: code calculates, the LLM chooses and decides, and code checks before saving. */
function ModuleLlmCode({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={240}>
      <Text x={12} y={68} anchor="start">
        LLM
      </Text>
      <Text x={12} y={186} anchor="start">
        코드
      </Text>
      <path
        d="M12 122H468"
        className="stroke-content-soft"
        strokeDasharray="4 4"
        strokeWidth="1.5"
      />
      <Box x={108} y={40} width={100} height={46} text="정보 선택" />
      <Box x={248} y={40} width={100} height={46} text="종목·비중" />
      <Box x={108} y={158} width={100} height={46} text="지표 계산" />
      <Box x={248} y={158} width={80} height={46} text="검증" />
      <Box x={368} y={158} width={80} height={46} text="저장" />
      <Arrow from={[158, 158]} to={[158, 86]} />
      <Arrow from={[208, 63]} to={[248, 63]} />
      <Arrow from={[288, 86]} to={[288, 158]} />
      <Arrow from={[328, 181]} to={[368, 181]} />
    </Frame>
  );
}

/** 1:50, articles: similar articles become one group, and one LLM call per group draws a graph of companies and events. */
function ModuleArticles({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={240}>
      {[40, 100, 160].map((y) => (
        <Box key={y} x={12} y={y} width={90} height={34} text="기사" />
      ))}
      {[57, 117, 177].map((cy) => (
        <Arrow key={cy} from={[102, cy]} to={[150, 123]} />
      ))}
      <Box x={150} y={100} width={100} height={46} text="묶음" />
      <Arrow from={[250, 123]} to={[290, 123]} />
      <Box x={290} y={100} width={120} height={46} text="LLM 한 번" />
      <Edge from={[200, 206]} to={[300, 200]} />
      <Edge from={[300, 200]} to={[380, 196]} />
      <Edge from={[380, 196]} to={[450, 206]} />
      <Arrow from={[350, 146]} to={[368, 175]} />
      <Node cx={200} cy={206} text="사건" />
      <Node cx={300} cy={200} text="기업" />
      <Node cx={380} cy={196} text="사건" />
      <Node cx={450} cy={206} text="기업" />
    </Frame>
  );
}

/** 1:50, evaluation: the clock lets through only what existed by then, and the stored portfolio is replayed. */
function ModuleEvaluation({ label }: DrawingProps) {
  const sources = ["뉴스", "공시", "시세"];
  return (
    <Frame label={label} width={480} height={260}>
      {sources.map((text, i) => (
        <Box
          key={text}
          x={12}
          y={30 + i * 60}
          width={120}
          height={40}
          text={text}
        />
      ))}
      {sources.map((_, i) => (
        <Arrow key={i} from={[132, 50 + i * 60]} to={[200, 110]} />
      ))}
      <Box x={200} y={90} width={90} height={40} text="시계" />
      <Arrow from={[290, 110]} to={[340, 110]} />
      <Box x={340} y={90} width={120} height={40} text="평가 환경" />
      <Box x={190} y={14} width={200} height={36} text="그 뒤에 나온 뉴스" />
      {/* A dashed line that stops at the clock: it does not get through */}
      <Arrow from={[245, 50]} to={[245, 84]} dashed />
      <path d="M231 90H259" className="stroke-line" strokeWidth="3" />
      <Box x={240} y={200} width={220} height={40} text="저장된 포트폴리오" />
      <Arrow from={[400, 200]} to={[400, 130]} />
      <Text x={410} y={170} anchor="start">
        재생
      </Text>
    </Frame>
  );
}

/** 1:5, batched saves: each stock saved on its own, against all stocks sorted by time and saved once. */
function ImplementationBatch({ label }: DrawingProps) {
  const columns = [0, 1, 2, 3, 4, 5].map((i) => 12 + i * 77);
  return (
    <Frame label={label} width={480} height={300}>
      <Text x={12} y={20} anchor="start">
        따로 저장
      </Text>
      {columns.map((x) => (
        <g key={x}>
          <Box x={x} y={30} width={68} height={32} text="종목" />
          <Arrow from={[x + 34, 62]} to={[x + 34, 92]} />
          <Box x={x} y={92} width={68} height={28} text="저장" />
        </g>
      ))}
      <path
        d="M12 150H468"
        className="stroke-content-soft"
        strokeDasharray="4 4"
        strokeWidth="1.5"
      />
      {columns.map((x, i) => (
        <g key={x}>
          <Box x={x} y={190} width={68} height={32} text="종목" />
          <Arrow from={[x + 34, 222]} to={[130 + i * 30, 250]} />
        </g>
      ))}
      <Box x={110} y={250} width={190} height={32} text="시간순 정렬" />
      <Arrow from={[300, 266]} to={[352, 266]} />
      <Box x={352} y={250} width={116} height={32} text="한 번에 저장" />
    </Frame>
  );
}

/** 1:5, subscription: one subscription is shared, and each visitor has a queue of up to 256 events. */
function ImplementationSubscription({ label }: DrawingProps) {
  const rows = [40, 100, 160];
  return (
    <Frame label={label} width={480} height={220}>
      <Box x={12} y={100} width={100} height={40} text="시세 서버" />
      <Arrow from={[112, 120]} to={[150, 120]} />
      <Box x={150} y={100} width={100} height={40} text="구독 하나" />
      <Text x={330} y={26}>
        256개로 제한
      </Text>
      {rows.map((y) => (
        <Arrow key={y} from={[250, 120]} to={[290, y + 18]} />
      ))}
      {rows.map((y) => (
        <g key={y}>
          <Box x={290} y={y} width={80} height={36} text="대기열" />
          <Arrow from={[370, y + 18]} to={[400, y + 18]} />
          <Box x={400} y={y} width={70} height={36} text="접속자" />
        </g>
      ))}
    </Frame>
  );
}

/** 1:5, connection swap: the new connection opens first, the old one closes later, and the two overlap. */
function ImplementationConnection({ label }: DrawingProps) {
  return (
    <Frame label={label} width={480} height={190}>
      <Text x={12} y={59} anchor="start">
        옛 연결
      </Text>
      <rect
        x="110"
        y="40"
        width="210"
        height="26"
        className="fill-sheet stroke-line"
        strokeWidth="2"
      />
      <Text x={12} y={129} anchor="start">
        새 연결
      </Text>
      <rect
        x="200"
        y="110"
        width="240"
        height="26"
        className="fill-sheet stroke-line"
        strokeWidth="2"
      />
      {/* The overlap, from the moment the new connection opens to the moment the old one closes */}
      <rect
        x="200"
        y="30"
        width="120"
        height="120"
        className="stroke-line"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <Text x={200} y={22}>
        먼저 열기
      </Text>
      <Text x={320} y={22}>
        옛 연결 닫기
      </Text>
      <Text x={260} y={172}>
        같은 시세가 두 번
      </Text>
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
