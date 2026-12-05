import PinCard from './PinCard'
import type { Pin, ReactionEmoji, Role, RoleNames } from '../lib/types'

export default function MasonryGrid({
  items,
  selectedId,
  role,
  roleNames,
  onSelect,
  onReact,
}: {
  items: Pin[]
  selectedId?: string | null
  role: Role
  roleNames: RoleNames
  onSelect?: (pin: Pin) => void
  onReact: (pinId: string, emoji: ReactionEmoji | null) => Promise<void>
}) {
  return (
    <div className="masonry">
      {items.map((pin) => (
        <div className="masonry-item" key={pin.id}>
          <PinCard
            pin={pin}
            role={role}
            roleNames={roleNames}
            selected={pin.id === selectedId}
            onSelect={onSelect}
            onReact={onReact}
          />
        </div>
      ))}
    </div>
  )
}
