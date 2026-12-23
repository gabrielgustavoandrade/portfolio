// STUB — replaced by the easter-egg agent. Keep the export name and props.
export function ThreeBodyTrigger({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      className={`egg-3body-trigger ${className}`.trim()}
      data-easter="three-body"
      aria-label="Open a three-body gravity simulation"
    />
  );
}
