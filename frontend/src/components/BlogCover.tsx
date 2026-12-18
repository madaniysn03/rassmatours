import { resolveCover, type BlogCover as Cover } from '../lib/blog'
import { SmartImage } from './SmartImage'

type Props = {
  cover: Cover | null
  className?: string
  imgClassName?: string
  sizes?: string
  priority?: boolean
  fill?: boolean
  /** "" : image décorative (la carte porte déjà le titre). */
  alt?: string
}

/** Couverture d'article : photo du site (variantes WebP/JPEG) ou photo envoyée depuis l'admin (deux tailles). */
export function BlogCoverImage({ cover, className = '', imgClassName = '', sizes = '100vw', priority = false, fill = false, alt }: Props) {
  const c = resolveCover(cover)
  if (c.kind === 'site') return <SmartImage image={c.image} className={className} imgClassName={imgClassName} sizes={sizes} priority={priority} fill={fill} alt={alt} />
  return (
    <div className={`${fill ? 'absolute inset-0' : 'relative'} overflow-hidden bg-sand ${className}`}>
      <img
        src={c.src}
        srcSet={`${c.small} ${c.smallWidth}w, ${c.src} ${c.width}w`}
        sizes={sizes}
        alt={alt ?? c.alt}
        width={c.width}
        height={c.height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  )
}
