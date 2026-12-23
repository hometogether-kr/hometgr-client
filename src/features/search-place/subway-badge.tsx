// Figma 지하철 노선 배지 5491:86529. 표시용 약칭은 검색·선택 데이터에 반영하지 않는다.
const lines = new Map<string, [string, string]>([
  ["1호선", ["1", "#0052a4"]],
  ["2호선", ["2", "#00a84d"]],
  ["3호선", ["3", "#ef7c1c"]],
  ["4호선", ["4", "#00a4e3"]],
  ["5호선", ["5", "#996cac"]],
  ["6호선", ["6", "#cd7c2f"]],
  ["7호선", ["7", "#747f00"]],
  ["8호선", ["8", "#e6186c"]],
  ["9호선", ["9", "#bdb092"]],
  ["경의중앙선", ["경의중앙", "#77c4a3"]],
  ["수인분당선", ["수인분당", "#fabe00"]],
  ["신분당선", ["신분당", "#d4003b"]],
  ["공항철도", ["공항", "#0090d2"]],
  ["경춘선", ["경춘", "#0c8e72"]],
  ["경강선", ["경강", "#003da5"]],
  ["서해선", ["서해", "#81a914"]],
  ["GTX-A", ["GTX-A", "#9a6292"]],
  ["우이신설선", ["우이신설", "#b7c450"]],
  ["신림선", ["신림", "#6789ca"]],
  ["인천1호선", ["인천1", "#7ca8d5"]],
  ["인천2호선", ["인천2", "#ed8b00"]],
  ["김포골드라인", ["김포골드", "#ad8605"]],
  ["용인에버라인", ["에버라인", "#509f22"]],
  ["의정부경전철", ["의정부", "#f39c00"]],
  ["위례선", ["위례", "#666c71"]],
]);

export function SubwayBadge({ line }: { line: string }) {
  const [text, backgroundColor] = lines.get(line.replace(/\s+/gu, "")) ?? [line, "#586477"];
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor }}
      className={`inline-flex min-h-[22px] max-w-full min-w-[22px] items-center justify-center rounded-full text-xs leading-[18px] font-bold text-[#fcfcfd] ${/^\d$/.test(text) ? "size-[22px]" : "px-2"}`}
    >
      {text}
    </span>
  );
}
