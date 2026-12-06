'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import PinCard from './PinCard'
import type { Pin, ReactionEmoji, Role, RoleNames } from '../lib/types'

const BATCH_SIZE = 48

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
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE)
  const [columnCount, setColumnCount] = useState(1)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const firstPinId = items[0]?.id

  useEffect(() => {
    setVisibleCount(BATCH_SIZE)
  }, [firstPinId])

  useEffect(() => {
    function updateColumnCount() {
      const nextCount = window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1
      setColumnCount((currentCount) => (currentCount === nextCount ? currentCount : nextCount))
    }

    updateColumnCount()
    window.addEventListener('resize', updateColumnCount)
    return () => window.removeEventListener('resize', updateColumnCount)
  }, [])

  const columns = useMemo(() => {
    const nextColumns = Array.from({ length: columnCount }, () => [] as Pin[])
    items.slice(0, visibleCount).forEach((pin, index) => {
      nextColumns[index % columnCount].push(pin)
    })
    return nextColumns
  }, [columnCount, items, visibleCount])

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || visibleCount >= items.length) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisibleCount(items.length)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((count) => Math.min(count + BATCH_SIZE, items.length))
        }
      },
      { rootMargin: '700px 0px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [items.length, visibleCount])

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {columns.map((column, columnIndex) => (
          <div className="flex min-w-0 flex-col gap-4" key={columnIndex}>
            {column.map((pin) => (
              <div className="masonry-item" data-pin-id={pin.id} key={pin.id}>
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
        ))}
      </div>
      {visibleCount < items.length ? <div ref={loadMoreRef} aria-hidden="true" className="h-px" /> : null}
    </>
  )
}
