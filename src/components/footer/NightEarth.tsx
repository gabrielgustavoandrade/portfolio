import type { CSSProperties } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import {
  DESKTOP,
  type Framing,
  limbPoint,
  MADRID,
  PHONE,
  pivot,
  project,
  stillBox,
} from './nightEarth';

type FrameProps = {
  id: 'phone' | 'desktop';
  framing: Framing;
  /** Scale for the marker so it reads the same in px. */
  unit: number;
  label: string;
};

/*
  Stacked layers sharing one viewBox:
    ground    the still (Europe at night, limb, sunrise) with Madrid on it;
              it never moves, because the ship lands on it
    dawn      sunrise glow; brightens with scroll, breathes
    orbit     satellite crossing along the limb
*/
function Frame({ id, framing, unit, label }: FrameProps) {
  const { view, leader, dawn, still } = framing;
  const { w, h } = view;
  const dawnC = limbPoint(view, dawn.angle);
  const m = project(MADRID.lat, MADRID.lon, view);
  const k = (n: number) => Math.round(n * unit * 10) / 10;
  const geo = pivot(view);
  const vars = {
    '--cx': geo.cx,
    '--cy': geo.cy,
    '--sat-y': geo.satY,
    '--sweep': geo.sweep,
  } as CSSProperties;
  const svgProps = {
    viewBox: `0 0 ${w} ${h}`,
    preserveAspectRatio: 'xMidYMin slice',
    focusable: 'false',
    'aria-hidden': true,
  } as const;

  return (
    <div
      className={`night-earth__frame night-earth__frame--${id}`}
      style={vars}
    >
      <div className="night-earth__ground">
        <img
          className="night-earth__still"
          src={still.src}
          width={still.width}
          height={still.height}
          style={stillBox(framing)}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <svg {...svgProps} className="night-earth__layer night-earth__callout">
          <defs>
            <radialGradient id={`ne-${id}-touch`}>
              <stop offset="0" stopColor="#FFE3B0" stopOpacity="0.9" />
              <stop offset="0.3" stopColor="#FFB04A" stopOpacity="0.4" />
              <stop offset="1" stopColor="#FFB04A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle
            className="night-earth__touch"
            cx={m.x}
            cy={m.y}
            r={k(34)}
            fill={`url(#ne-${id}-touch)`}
          />
          <circle
            className="night-earth__ping"
            cx={m.x}
            cy={m.y}
            r={k(9)}
            fill="none"
            stroke="#FFD9A0"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          <circle data-madrid="" cx={m.x} cy={m.y} r={k(3.4)} fill="#FFF7E6" />
          <path
            className="night-earth__leader"
            d={`M${m.x + k(4)} ${m.y + k(7)}L${m.x + leader.dx} ${m.y + leader.dy}`}
            fill="none"
            stroke="#F3EBD8"
            strokeOpacity="0.8"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          className="night-earth__label"
          style={{
            left: `${(((m.x + leader.dx) / w) * 100).toFixed(2)}%`,
            top: `${(((m.y + leader.dy) / h) * 100).toFixed(2)}%`,
          }}
        >
          {label}
        </span>
      </div>

      <div className="night-earth__dawn">
        <svg
          {...svgProps}
          className="night-earth__layer night-earth__dawn-art amb"
        >
          <defs>
            <radialGradient
              id={`ne-${id}-dawn`}
              gradientUnits="userSpaceOnUse"
              cx={dawnC.x}
              cy={dawnC.y}
              r={dawn.radius}
            >
              <stop offset="0" stopColor="#FFF1D6" stopOpacity="0.6" />
              <stop offset="0.12" stopColor="#FFD9A0" stopOpacity="0.26" />
              <stop offset="0.45" stopColor="#FFB04A" stopOpacity="0.08" />
              <stop offset="1" stopColor="#FFB04A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle
            data-dawn=""
            cx={dawnC.x}
            cy={dawnC.y}
            r={dawn.radius}
            fill={`url(#ne-${id}-dawn)`}
          />
        </svg>
      </div>

      <div className="night-earth__orbit" aria-hidden="true">
        <div className="night-earth__spin amb">
          <span className="night-earth__sat" />
        </div>
      </div>
    </div>
  );
}

/** The one Earth of the page: home, with Madrid marked where the ship lands. */
export function NightEarth() {
  const { t } = useI18n();
  return (
    <figure className="night-earth" role="img" aria-label={t.footer.earthLabel}>
      <Frame id="phone" framing={PHONE} unit={1.15} label={t.footer.city} />
      <Frame id="desktop" framing={DESKTOP} unit={1} label={t.footer.city} />
    </figure>
  );
}
