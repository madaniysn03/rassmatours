/**
 * Markdown simple des articles du blog, rendu en éléments React (jamais de HTML brut : rien à assainir).
 *
 * Blocs : ## titre, ### sous-titre, paragraphes, listes « - » et « 1. », citations « > », séparateur « --- »,
 * image seule sur sa ligne ![description](adresse "1200x800"). Le « # » simple devient un ## : la page n'a qu'un H1.
 * En ligne : **gras**, *italique*, [lien](adresse). Liens internes (/tours/...) : navigation du site, slash final ajouté.
 */
import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import { apiUrl } from './api'

type Block =
  | { type: 'h2' | 'h3' | 'p' | 'quote'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'img'; alt: string; src: string; width?: number; height?: number }
  | { type: 'hr' }

const IMG_RE = /^!\[([^\]]*)\]\(\s*(\S+?)(?:\s+"(\d{1,4})x(\d{1,4})")?\s*\)$/
const UL_RE = /^\s*[-*]\s+(.*)$/
const OL_RE = /^\s*\d+[.)]\s+(.*)$/

export function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ type: 'p', text: para.join(' ') })
    para = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) {
      flush()
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      flush()
      blocks.push({ type: heading[1].length >= 3 ? 'h3' : 'h2', text: heading[2] })
      continue
    }
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flush()
      blocks.push({ type: 'hr' })
      continue
    }
    const img = IMG_RE.exec(line)
    if (img) {
      flush()
      blocks.push({ type: 'img', alt: img[1], src: img[2], width: img[3] ? Number(img[3]) : undefined, height: img[4] ? Number(img[4]) : undefined })
      continue
    }
    const list = UL_RE.test(line) ? 'ul' : OL_RE.test(line) ? 'ol' : null
    if (list) {
      flush()
      const re = list === 'ul' ? UL_RE : OL_RE
      const items: string[] = []
      while (i < lines.length && re.test(lines[i])) {
        items.push(re.exec(lines[i])![1].trim())
        i++
      }
      i--
      blocks.push({ type: list, items })
      continue
    }
    if (line.startsWith('>')) {
      flush()
      const quote: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quote.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      i--
      blocks.push({ type: 'quote', text: quote.join(' ') })
      continue
    }
    para.push(line)
  }
  flush()
  return blocks
}

/** Adresse interne normalisée (slash final), ou null si le lien n'est pas interne. */
export function internalPath(href: string) {
  if (!href.startsWith('/') || href.startsWith('//')) return null
  const [, path, rest = ''] = /^([^?#]*)(.*)$/.exec(href)!
  const last = path.split('/').pop() ?? ''
  return (path.endsWith('/') || last.includes('.') ? path : `${path}/`) + rest
}

const safeHref = (href: string) => /^(https?:|mailto:|tel:)/i.test(href)

/** Gras, italique et liens. */
export function renderInline(text: string, keyPrefix = 'i'): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_/g
  let last = 0
  let m: RegExpExecArray | null
  let n = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const key = `${keyPrefix}-${n++}`
    if (m[1] !== undefined) {
      const label = renderInline(m[1], key)
      const internal = internalPath(m[2])
      if (internal) out.push(<Link key={key} to={internal}>{label}</Link>)
      else if (safeHref(m[2]))
        out.push(
          <a key={key} href={m[2]} target="_blank" rel="noopener noreferrer">
            {label}
          </a>,
        )
      else out.push(<Fragment key={key}>{label}</Fragment>)
    } else if (m[3] !== undefined) out.push(<strong key={key}>{renderInline(m[3], key)}</strong>)
    else out.push(<em key={key}>{renderInline(m[4] ?? m[5], key)}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Texte brut (sans balisage), pour un extrait ou un comptage. */
export const plainText = (md: string) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_#>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Liens internes d'un texte (pour signaler dans l'admin ceux qui ne mènent à aucune page). */
export const internalLinks = (md: string) =>
  [...md.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => internalPath(m[1])!).filter((p) => !p.startsWith('/api/'))

export function Markdown({ source }: { source: string }) {
  return (
    <>
      {parseBlocks(source).map((b, i) => {
        const key = `b${i}`
        switch (b.type) {
          case 'h2':
            return <h2 key={key}>{renderInline(b.text, key)}</h2>
          case 'h3':
            return <h3 key={key}>{renderInline(b.text, key)}</h3>
          case 'p':
            return <p key={key}>{renderInline(b.text, key)}</p>
          case 'quote':
            return (
              <blockquote key={key}>
                <p>{renderInline(b.text, key)}</p>
              </blockquote>
            )
          case 'ul':
          case 'ol': {
            const List = b.type
            return (
              <List key={key}>
                {b.items.map((it, j) => (
                  <li key={j}>{renderInline(it, `${key}-${j}`)}</li>
                ))}
              </List>
            )
          }
          case 'hr':
            return <hr key={key} />
          case 'img': {
            if (!b.src.startsWith('/') && !/^https:/i.test(b.src)) return null
            const small = /^\/api\/gallery-image\/[a-z0-9-]+$/.test(b.src) && !b.src.endsWith('-small') ? `${b.src}-small` : null
            return (
              <figure key={key}>
                <img
                  src={apiUrl(b.src)}
                  srcSet={small && b.width && b.height ? `${apiUrl(small)} ${Math.round(b.width * Math.min(1, 400 / b.height, 720 / b.width))}w, ${apiUrl(b.src)} ${b.width}w` : undefined}
                  sizes="(min-width: 768px) 720px, 100vw"
                  alt={b.alt}
                  width={b.width}
                  height={b.height}
                  loading="lazy"
                  decoding="async"
                />
                {b.alt && <figcaption>{b.alt}</figcaption>}
              </figure>
            )
          }
        }
      })}
    </>
  )
}
