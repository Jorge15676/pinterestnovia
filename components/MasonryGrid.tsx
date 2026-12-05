import PinCard from './PinCard'
import type { Pin, ReactionEmoji, Role } from '../lib/types'

export default function MasonryGrid({
  items,
  selectedId,
  role,
  onSelect,
  onReact,
}: {
  items: Pin[]
  selectedId?: string | null
  role: Role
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
            selected={pin.id === selectedId}
            onSelect={onSelect}
            onReact={onReact}
          />
        </div>
      ))}
    </div>
  )
}
