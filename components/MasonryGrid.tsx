'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PinCard from './PinCard'
import type { Pin, ReactionEmoji, Role, RoleNames } from '../lib/types'
import type { RoleColors } from '../lib/profileColors'

const BATCH_SIZE = 48
const PIN_ROOT_MARGIN = '1200px 0px'

type PinVisibilityListener = (isNearViewport: boolean, height: number) => void

function VirtualizedPin({
  pin,
  selected,
  role,
  roleNames,
  roleColors,
  onSelect,
  onReact,
  registerVisibility,
}: {
  pin: Pin
  selected: boolean
  role: Role
  roleNames: RoleNames
  roleColors: RoleColors
  onSelect?: (pin: Pin) => void
  onReact: (pinId: string, emoji: ReactionEmoji | null) => Promise<void>
  registerVisibility: (node: HTMLElement, listener: PinVisibilityListener | null) => void
}) {
  const nodeRef = useRef<HTMLDivElement>(null)
  const [isNearViewport, setIsNearViewport] = useState(true)
  const [reservedHeight, setReservedHeight] = useState<number>()

  const handleVisibility = useCallback<PinVisibilityListener>((isNear, height) => {
    if (height > 0) setReservedHeight(Math.ceil(height))
    setIsNearViewport(isNear)
  }, [])

  const setNode = useCallback((node: HTMLDivElement | null) => {
    if (nodeRef.current && nodeRef.current !== node) {
      registerVisibility(nodeRef.current, null)
    }
    nodeRef.current = node
    if (node) registerVisibility(node, handleVisibility)
  }, [handleVisibility, registerVisibility])

  return (
    <div
      ref={setNode}
      className="masonry-item"
      data-pin-id={pin.id}
      style={!isNearViewport && reservedHeight ? { height: reservedHeight } : undefined}
    >
      {isNearViewport ? (
        <PinCard
          pin={pin}
          role={role}
          roleNames={roleNames}
          roleColors={roleColors}
          selected={selected}
          onSelect={onSelect}
          onReact={onReact}
        />
      ) : null}
    </div>
  )
}

export default function MasonryGrid({
  items,
  selectedId,
  role,
  roleNames,
  roleColors,
  onSelect,
  onReact,
}: {
  items: Pin[]
  selectedId?: string | null
  role: Role
  roleNames: RoleNames
  roleColors: RoleColors
  onSelect?: (pin: Pin) => void
  onReact: (pinId: string, emoji: ReactionEmoji | null) => Promise<void>
}) {
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE)
  const [columnCount, setColumnCount] = useState(1)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const pinObserverRef = useRef<IntersectionObserver | null>(null)
  const pinListenersRef = useRef(new Map<Element, PinVisibilityListener>())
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

  const registerVisibility = useCallback((node: HTMLElement, listener: PinVisibilityListener | null) => {
    if (listener) {
      pinListenersRef.current.set(node, listener)
      pinObserverRef.current?.observe(node)
      return
    }
    pinObserverRef.current?.unobserve(node)
    pinListenersRef.current.delete(node)
  }, [])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const listener = pinListenersRef.current.get(entry.target)
        listener?.(entry.isIntersecting, entry.boundingClientRect.height)
      }
    }, { rootMargin: PIN_ROOT_MARGIN })

    pinObserverRef.current = observer
    pinListenersRef.current.forEach((_listener, node) => observer.observe(node))
    return () => {
      observer.disconnect()
      pinObserverRef.current = null
    }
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
              <VirtualizedPin
                key={pin.id}
                pin={pin}
                selected={pin.id === selectedId}
                role={role}
                roleNames={roleNames}
                roleColors={roleColors}
                onSelect={onSelect}
                onReact={onReact}
                registerVisibility={registerVisibility}
              />
            ))}
          </div>
        ))}
      </div>
      {visibleCount < items.length ? <div ref={loadMoreRef} aria-hidden="true" className="h-px" /> : null}
    </>
  )
}
