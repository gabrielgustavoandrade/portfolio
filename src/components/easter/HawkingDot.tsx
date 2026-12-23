// STUB — replaced by the easter-egg agent. Keep the export name and props.
export function HawkingDot({ className = '' }: { className?: string }) {
  return (
    <span className={`egg-hawking ${className}`.trim()}>
      <button
        type="button"
        data-easter="hawking"
        aria-label="A distant amber point"
      />
    </span>
  );
}
