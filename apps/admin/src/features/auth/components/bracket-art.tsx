import { cn } from "@/lib/utils";

type Team = {
  seed: number;
  // Width of the placeholder bar standing in for the team name
  nameWidth: number;
  score: number;
  won?: boolean;
};

type Match = [Team, Team];

const MATCH_WIDTH = 124;
const ROW_HEIGHT = 22;
const MATCH_HEIGHT = ROW_HEIGHT * 2;
const COLUMN_GAP = 36;
const CHAMPION_WIDTH = 104;
const HEIGHT = 180;
const PADDING = 2;

const semifinals: Match[] = [
  [
    { seed: 1, nameWidth: 52, score: 2, won: true },
    { seed: 4, nameWidth: 40, score: 0 },
  ],
  [
    { seed: 2, nameWidth: 46, score: 1 },
    { seed: 3, nameWidth: 36, score: 2, won: true },
  ],
];

const final: Match = [
  { seed: 1, nameWidth: 52, score: 3, won: true },
  { seed: 3, nameWidth: 36, score: 1 },
];

// The champion's route through the bracket is highlighted
const CHAMPION_SEED = 1;

const columnX = (column: number) => column * (MATCH_WIDTH + COLUMN_GAP);
const semifinalY = (index: number) => (HEIGHT / semifinals.length) * (index + 0.5);
const centerY = HEIGHT / 2;
const WIDTH = columnX(2) + CHAMPION_WIDTH;

function TeamRow({ team, x, y, highlighted }: { team: Team; x: number; y: number; highlighted: boolean }) {
  const midY = y + ROW_HEIGHT / 2;
  return (
    <g>
      <rect x={x} y={y} width={18} height={ROW_HEIGHT} className="fill-white/6" />
      <text
        x={x + 9}
        y={midY}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-white/50 font-heading text-[9px] font-semibold"
      >
        {team.seed}
      </text>
      <rect
        x={x + 26}
        y={midY - 3}
        width={team.nameWidth}
        height={6}
        rx={3}
        className={cn(highlighted ? "fill-primary" : team.won ? "fill-white/55" : "fill-white/20")}
      />
      <rect
        x={x + MATCH_WIDTH - ROW_HEIGHT}
        y={y}
        width={ROW_HEIGHT}
        height={ROW_HEIGHT}
        className={cn(highlighted ? "fill-primary" : "fill-white/6")}
      />
      <text
        x={x + MATCH_WIDTH - ROW_HEIGHT / 2}
        y={midY}
        textAnchor="middle"
        dominantBaseline="central"
        className={cn(
          "font-heading text-[11px] font-bold",
          highlighted ? "fill-primary-foreground" : team.won ? "fill-white" : "fill-white/40",
        )}
      >
        {team.score}
      </text>
    </g>
  );
}

function MatchBox({ match, x, centerY: cy }: { match: Match; x: number; centerY: number }) {
  const top = cy - MATCH_HEIGHT / 2;
  const onChampionPath = match.some((team) => team.seed === CHAMPION_SEED);
  return (
    <g>
      <rect
        x={x}
        y={top}
        width={MATCH_WIDTH}
        height={MATCH_HEIGHT}
        rx={3}
        vectorEffect="non-scaling-stroke"
        className={cn("fill-white/4", onChampionPath ? "stroke-primary/60" : "stroke-white/15")}
      />
      {match.map((team, index) => (
        <TeamRow
          key={team.seed}
          team={team}
          x={x}
          y={top + index * ROW_HEIGHT}
          highlighted={team.seed === CHAMPION_SEED && Boolean(team.won)}
        />
      ))}
      <line
        x1={x}
        x2={x + MATCH_WIDTH}
        y1={cy}
        y2={cy}
        vectorEffect="non-scaling-stroke"
        className="stroke-white/10"
      />
    </g>
  );
}

// Line from a match's right edge to a row of the next column
function Connector({ fromX, fromY, toX, toY, highlighted }: { fromX: number; fromY: number; toX: number; toY: number; highlighted: boolean }) {
  const midX = fromX + COLUMN_GAP / 2;
  return (
    <path
      d={`M${fromX} ${fromY}H${midX}V${toY}H${toX}`}
      vectorEffect="non-scaling-stroke"
      className={highlighted ? "stroke-primary" : "stroke-white/20"}
      strokeWidth={highlighted ? 2 : 1}
    />
  );
}

// Decorative semifinal → final → champion bracket
export function BracketArt({ className }: { className?: string }) {
  const finalX = columnX(1);
  const championX = columnX(2);

  return (
    <svg
      viewBox={`${-PADDING} ${-PADDING} ${WIDTH + PADDING * 2} ${HEIGHT + PADDING * 2}`}
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {semifinals.map((match, index) => {
        // Each semifinal's winner takes the matching row of the final
        const toY = centerY + (index === 0 ? -ROW_HEIGHT / 2 : ROW_HEIGHT / 2);
        return (
          <Connector
            key={index}
            fromX={MATCH_WIDTH}
            fromY={semifinalY(index)}
            toX={finalX}
            toY={toY}
            highlighted={match.some((team) => team.seed === CHAMPION_SEED)}
          />
        );
      })}
      <Connector fromX={finalX + MATCH_WIDTH} fromY={centerY} toX={championX} toY={centerY} highlighted />

      {semifinals.map((match, index) => (
        <MatchBox key={index} match={match} x={columnX(0)} centerY={semifinalY(index)} />
      ))}
      <MatchBox match={final} x={finalX} centerY={centerY} />

      <g>
        <rect
          x={championX}
          y={centerY - MATCH_HEIGHT / 2}
          width={CHAMPION_WIDTH}
          height={MATCH_HEIGHT}
          rx={3}
          vectorEffect="non-scaling-stroke"
          className="fill-primary/15 stroke-primary"
        />
        <text
          x={championX + 10}
          y={centerY - 9}
          dominantBaseline="central"
          letterSpacing={1.5}
          className="fill-primary font-heading text-[8px] font-bold"
        >
          CHAMPION
        </text>
        <rect x={championX + 10} y={centerY + 6} width={52} height={6} rx={3} className="fill-white/80" />
      </g>
    </svg>
  );
}
