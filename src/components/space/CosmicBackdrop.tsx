import type { CSSProperties } from 'react';
import { STAR_LAYERS } from './stars';
import './CosmicBackdrop.css';

type LayerName = keyof typeof STAR_LAYERS;

function layerStyle(name: LayerName): CSSProperties {
  const { image, size } = STAR_LAYERS[name];
  return { backgroundImage: image, backgroundSize: `${size}px ${size}px` };
}

/** Fixed full-viewport star field + nebula washes behind everything. */
export function CosmicBackdrop() {
  return (
    <div className="cosmos" aria-hidden="true">
      <div className="cosmos__layer cosmos__layer--far" style={layerStyle('far')} />
      <div className="cosmos__layer cosmos__layer--mid" style={layerStyle('mid')} />
      <div className="cosmos__layer cosmos__layer--near" style={layerStyle('near')} />
    </div>
  );
}
