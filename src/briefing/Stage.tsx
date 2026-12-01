import { STEPS } from "./schema";
import { cn } from "@/lib/utils";

interface Props {
  levels: number[];
  /** faixa de verba: guerrilha = fumaça leve, tech = lasers, escala = fogos suaves + multidão */
  tier?: "guerrilha" | "tech" | "escala" | null | undefined;
  className?: string;
  label?: string;
}

/** Sequência oficial Vibez: rosa → roxo → azul. Os jogos sempre usam o tema Vibez;
 *  a cor da marca do cliente é apenas um dado coletado, nunca altera o palco. */
const VIBEZ = ["var(--vibez-pink-bright)", "var(--vibez-purple-bright)", "var(--vibez-blue-bright)"];

/**
 * Palco minimalista 2D que ganha elementos conforme as respostas aplicáveis
 * de cada fase (níveis 0..1) — nunca por mera visita. Sem flashes/strobe;
 * animações são lentas e desligadas com prefers-reduced-motion (CSS global).
 */
export function Stage({ levels, tier, className, label }: Props) {
  const l = (i: number) => Math.max(0, Math.min(1, levels[i] ?? 0));
  const op = (i: number) => 0.08 + 0.92 * l(i);
  const desc = label ?? `Palco: ${STEPS.map((s, i) => `${s.element} ${Math.round(l(i) * 100)}%`).join(", ")}`;
  const moversOn = Math.round(l(1) * 3);
  const lasersOn = Math.round(l(2) * 3);
  const crowd = Math.round(l(4) * 14) + (tier === "escala" ? 6 : 0);
  return (
    <svg viewBox="0 0 400 190" role="img" aria-label={desc} className={cn("w-full rounded-2xl", className)} style={{ background: "var(--stage-night)" }}>
      {/* refletores (fase 4) */}
      <g style={{ opacity: l(3) }} className={l(3) > 0 ? "animate-beam" : undefined}>
        <polygon points="70,22 40,150 120,150" style={{ fill: "var(--stage-beam)", opacity: 0.14 }} />
        <polygon points="330,22 280,150 360,150" style={{ fill: "var(--stage-beam)", opacity: 0.14 }} />
        <polygon points="200,18 160,150 240,150" style={{ fill: "var(--vibez-purple-bright)", opacity: 0.16 }} />
      </g>
      {/* lasers (fase 3 — direção criativa; reforçados na faixa "tech") */}
      <g style={{ opacity: Math.max(l(2), tier === "tech" ? 0.85 : 0) }}>
        {[0, 1, 2].map((i) => (
          <line key={i} x1={90 + i * 110} y1="20" x2={40 + i * 160} y2="150"
            stroke={i < lasersOn || tier === "tech" ? VIBEZ[i] : "var(--muted)"}
            strokeWidth="1.5" opacity={i < lasersOn || tier === "tech" ? 0.75 : 0.1} strokeDasharray="6 4" />
        ))}
      </g>
      {/* treliças (fase 1) */}
      <g style={{ opacity: op(0) }} stroke="var(--muted-foreground)" strokeWidth="2.5" fill="none">
        <path d="M40 150 V20 H360 V150" />
        <path d="M40 20 l12 10 M360 20 l-12 10 M80 20 v6 M120 20 v6 M160 20 v6 M240 20 v6 M280 20 v6 M320 20 v6" strokeWidth="1.5" />
        <path d="M40 20 L64 44 M64 20 L40 44 M336 20 L360 44 M360 20 L336 44" strokeWidth="1.5" />
      </g>
      {/* moving lights na sequência rosa-roxo-azul (fase 2) */}
      {[0, 1, 2].map((i) => {
        const on = i < moversOn;
        const cx = 140 + i * 60;
        return (
          <g key={i} style={{ opacity: on ? 1 : 0.25 }}>
            <rect x={cx - 7} y="24" width="14" height="10" rx="3" style={{ fill: "var(--secondary)", stroke: "var(--muted-foreground)" }} strokeWidth="1" />
            <circle cx={cx} cy="34" r="4" style={{ fill: on ? VIBEZ[i] : "var(--muted-foreground)" }} />
            {on && <polygon points={`${cx},38 ${cx - 16},150 ${cx + 16},150`} style={{ fill: VIBEZ[i], opacity: 0.12 }} />}
          </g>
        );
      })}
      {/* palco */}
      <rect x="40" y="140" width="320" height="16" rx="3" style={{ fill: "var(--secondary)", stroke: "var(--muted-foreground)" }} opacity={0.5 + 0.5 * l(0)} />
      {/* PA / line arrays (fase 1) */}
      <g style={{ opacity: op(0) }}>
        {[50, 326].map((x) => (
          <g key={x}>
            {[0, 1, 2].map((r) => (
              <rect key={r} x={x} y={92 + r * 16} width="24" height="13" rx="3" style={{ fill: "var(--secondary)", stroke: "var(--muted-foreground)" }} strokeWidth="1" />
            ))}
          </g>
        ))}
      </g>
      {/* letreiro de estreia (fase 6) */}
      <g style={{ opacity: op(5) }}>
        <rect x="140" y="52" width="120" height="30" rx="6" style={{ fill: l(5) >= 1 ? "var(--primary)" : "var(--secondary)", stroke: "var(--primary)" }} strokeWidth="2" />
        <text x="200" y="72" textAnchor="middle" style={{ fill: "var(--primary-foreground)", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 13, letterSpacing: 2 }}>ESTREIA</text>
      </g>
      {/* fumaça leve (faixa guerrilha) */}
      {tier === "guerrilha" && (
        <g aria-hidden className="animate-beam" style={{ opacity: 0.5 }}>
          <ellipse cx="120" cy="132" rx="46" ry="10" style={{ fill: "var(--muted-foreground)", opacity: 0.25 }} />
          <ellipse cx="280" cy="134" rx="52" ry="9" style={{ fill: "var(--muted-foreground)", opacity: 0.2 }} />
        </g>
      )}
      {/* fogos suaves (faixa escala) — pontos rosa/roxo/azul com brilho lento, nunca strobe */}
      {tier === "escala" && (
        <g aria-hidden className="animate-beam">
          {[[70, 14], [150, 8], [250, 12], [330, 10], [200, 6]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.5" style={{ fill: VIBEZ[i % 3], opacity: 0.8 }} />
          ))}
        </g>
      )}
      {/* público (fase 5; reforçado na faixa escala) */}
      <g>
        {Array.from({ length: 20 }, (_, i) => {
          const x = 24 + i * 18 + (i % 2) * 5;
          const on = i < crowd;
          return (
            <g key={i} style={{ opacity: on ? 1 : 0.1, fill: on ? VIBEZ[i % 3] : "var(--muted-foreground)" }}>
              <circle cx={x} cy={168} r={5} />
              <rect x={x - 7} y={173} width={14} height={15} rx={5} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
