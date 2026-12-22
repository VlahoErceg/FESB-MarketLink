import type { Product } from '../types'

type ProductArtworkProps = {
  product: Product
  emojiClassName: string
  photoClassName: string
}

export function ProductArtwork({
  product,
  emojiClassName,
  photoClassName,
}: ProductArtworkProps) {
  return product.imageUrl ? (
    <img
      className={photoClassName}
      src={product.imageUrl}
      alt={product.name}
      loading="lazy"
    />
  ) : (
    <span className={emojiClassName}>{product.image}</span>
  )
}
