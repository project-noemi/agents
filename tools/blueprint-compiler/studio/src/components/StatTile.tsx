import type { ReactNode } from 'react'
import { Icon } from './Icon'
import type { IconName } from './Icon'

type Props = { label: string; value: ReactNode; hint?: ReactNode; icon?: IconName }

// One headline number: a label, the value, and a short note under it.
export function StatTile({ label, value, hint, icon }: Props) {
  return (
    <div className="stat-tile" role="group" aria-label={label}>
      <p className="stat-label">
        {icon ? <Icon name={icon} /> : null}
        {label}
      </p>
      <p className="stat-value">{value}</p>
      {hint ? <p className="stat-hint">{hint}</p> : null}
    </div>
  )
}
