import { useI18n } from '../../i18n/I18nProvider';
import {
  buildScene,
  DESKTOP,
  type Framing,
  limbPoint,
  PHONE,
} from './nightEarth';

const SCENES = {
  phone: buildScene(PHONE.view),
  desktop: buildScene(DESKTOP.view),
};

const LAND = '#0c1424';
const OCEAN = '#01040c';

function cityColor(weight: number) {
  if (weight >= 4) return '#FFF1D6';
  if (weight >= 2.5) return '#FFD9A0';
  return '#FFB04A';
}

type FrameProps = {
  id: 'phone' | 'desktop';
  framing: Framing;
  /** Scale for lights and hairline gaps so they read the same in px. */
  unit: number;
  label: string;
};

function Frame({ id, framing, unit, label }: FrameProps) {
  const { view, leader, dawn } = framing;
  const scene = SCENES[id];
  const { cx, cy, r, w, h } = view;
  const atmoR = r + 90;
  const dawnC = limbPoint(view, dawn.angle);
  const dawnA = limbPoint(view, dawn.from);
  const dawnB = limbPoint(view, dawn.to);
  const m = scene.madrid;
  const k = (n: number) => Math.round(n * unit * 10) / 10;

  return (
    <div className={`night-earth__frame night-earth__frame--${id}`}>
      <svg
        className="night-earth__svg"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="xMidYMin slice"
        focusable="false"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`ne-${id}-disk`}>
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
          <radialGradient id={`ne-${id}-halo`}>
            <stop offset="0" stopColor="#FFF1D6" stopOpacity="0.85" />
            <stop offset="0.22" stopColor="#FFB04A" stopOpacity="0.34" />
            <stop offset="1" stopColor="#FFB04A" stopOpacity="0" />
          </radialGradient>
          <radialGradient
            id={`ne-${id}-atmo`}
            gradientUnits="userSpaceOnUse"
            cx={cx}
            cy={cy}
            r={atmoR}
          >
            <stop offset={r / atmoR} stopColor="#4A9BFF" stopOpacity="0.4" />
            <stop
              offset={(r + 20) / atmoR}
              stopColor="#4A9BFF"
              stopOpacity="0.14"
            />
            <stop
              offset={(r + 55) / atmoR}
              stopColor="#4A9BFF"
              stopOpacity="0.04"
            />
            <stop offset="1" stopColor="#4A9BFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient
            id={`ne-${id}-inner`}
            gradientUnits="userSpaceOnUse"
            cx={cx}
            cy={cy}
            r={r}
          >
            <stop offset="0.93" stopColor="#4A9BFF" stopOpacity="0" />
            <stop offset="0.985" stopColor="#4A9BFF" stopOpacity="0.2" />
            <stop offset="1" stopColor="#9FC0FF" stopOpacity="0.36" />
          </radialGradient>
          <radialGradient
            id={`ne-${id}-dawn`}
            gradientUnits="userSpaceOnUse"
            cx={dawnC.x}
            cy={dawnC.y}
            r={dawn.radius}
          >
            <stop offset="0" stopColor="#FFD9A0" stopOpacity="0.8" />
            <stop offset="0.18" stopColor="#FFB04A" stopOpacity="0.5" />
            <stop offset="0.5" stopColor="#4A9BFF" stopOpacity="0.24" />
            <stop offset="1" stopColor="#4A9BFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={cx} cy={cy} r={atmoR} fill={`url(#ne-${id}-atmo)`} />
        <circle cx={cx} cy={cy} r={r} fill={OCEAN} />

        <g clipPath={`url(#ne-${id}-disk)`}>
          <path
            d={scene.land.join('')}
            fill={LAND}
            stroke="rgba(159,192,255,0.26)"
            strokeWidth="1"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <g strokeLinecap="round" fill="none">
            <path
              d={scene.dots[0]}
              stroke="#FFB04A"
              strokeOpacity="0.5"
              strokeWidth={k(1.1)}
            />
            <path
              d={scene.dots[1]}
              stroke="#FFD9A0"
              strokeOpacity="0.7"
              strokeWidth={k(1.6)}
            />
            <path
              d={scene.dots[2]}
              stroke="#FFF1D6"
              strokeOpacity="0.88"
              strokeWidth={k(2.2)}
            />
          </g>
          {scene.cities.map((c) => (
            <circle
              key={`${c.name}-h`}
              cx={c.x}
              cy={c.y}
              r={k(4 + c.weight * 3.2)}
              fill={`url(#ne-${id}-halo)`}
            />
          ))}
          {scene.cities.map((c) => (
            <circle
              key={`${c.name}-c`}
              cx={c.x}
              cy={c.y}
              r={k(0.8 + c.weight * 0.34)}
              fill={cityColor(c.weight)}
            />
          ))}
          <circle cx={cx} cy={cy} r={r} fill={`url(#ne-${id}-inner)`} />
        </g>

        <g fill="none">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            stroke="#4A9BFF"
            strokeOpacity="0.08"
            strokeWidth="16"
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            stroke="#4A9BFF"
            strokeOpacity="0.22"
            strokeWidth="5"
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            stroke="#9FC0FF"
            strokeOpacity="0.9"
            strokeWidth="1.5"
          />
        </g>

        <circle
          cx={dawnC.x}
          cy={dawnC.y}
          r={dawn.radius}
          fill={`url(#ne-${id}-dawn)`}
        />
        <path
          d={`M${dawnA.x} ${dawnA.y}A${r} ${r} 0 0 1 ${dawnB.x} ${dawnB.y}`}
          fill="none"
          stroke="#FFB04A"
          strokeOpacity="0.28"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d={`M${dawnA.x} ${dawnA.y}A${r} ${r} 0 0 1 ${dawnB.x} ${dawnB.y}`}
          fill="none"
          stroke="#FFF1D6"
          strokeOpacity="0.85"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        <circle
          cx={m.x}
          cy={m.y}
          r={k(8)}
          fill="none"
          stroke="#F3EBD8"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={`M${m.x + k(5.6)} ${m.y + k(5.6)}L${leader.x} ${leader.y}H${leader.labelX - 4}`}
          fill="none"
          stroke="#F3EBD8"
          strokeOpacity="0.7"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        className="night-earth__label"
        style={{
          left: `${(((leader.labelX - 4) / w) * 100).toFixed(2)}%`,
          top: `${((leader.y / h) * 100).toFixed(2)}%`,
        }}
      >
        {label}
      </span>
    </div>
  );
}

/** The night side of Earth over Iberia, drawn procedurally as inline SVG. */
export function NightEarth() {
  const { t } = useI18n();
  return (
    <figure className="night-earth" role="img" aria-label={t.footer.earthLabel}>
      <Frame id="phone" framing={PHONE} unit={1.15} label={t.footer.city} />
      <Frame id="desktop" framing={DESKTOP} unit={1} label={t.footer.city} />
    </figure>
  );
}
