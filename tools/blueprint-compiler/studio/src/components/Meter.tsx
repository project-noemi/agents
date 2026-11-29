// A thin horizontal bar for comparing one measure across rows. It carries no
// visible text; the number is written next to it, so the bar is never the only
// way to read the value.
export function Meter({ label, value }: { label: string; value: number }) {
  const pct = Math.round(Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0)) * 100)
  return (
    <div className="meter" role="img" aria-label={`${label}: ${pct}% of the largest`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}
