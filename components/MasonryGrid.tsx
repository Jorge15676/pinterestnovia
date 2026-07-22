import PinCard from './PinCard'

export default function MasonryGrid({ items }: { items: any[] }) {
  return (
    <div className="masonry">
      {items.map((p: any) => (
        <div className="masonry-item" key={p.id}>
          <PinCard pin={p} />
        </div>
      ))}
    </div>
  )
}
