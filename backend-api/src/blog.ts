/**
 * Blog : validation des articles envoyés par l'admin, résumé public, articles d'exemple et reconstruction du site.
 *
 * Les pages du blog sont prérendues en HTML au build du site (frontend/scripts/prerender.mjs lit /api/blog) :
 * c'est ce HTML que Google lit. Un article publié est visible tout de suite (la page le charge depuis l'API), et le
 * site est reconstruit automatiquement si SITE_REBUILD_URL est défini (webhook ou API de déploiement, ex. Dokploy).
 */
import { config } from './config.ts'
import { blog, flags, gallery, newId, type BlogCover, type BlogPost } from './storage.ts'
import { seedPosts } from './blog-seed.ts'

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const LIMITS = { slug: 80, title: 120, metaTitle: 50, description: 160, body: 60_000 }

/** Champs publics d'un article dans la liste (sans le texte). */
export const summary = ({ body, ...p }: BlogPost) => ({ ...p, readingMinutes: readingMinutes(body) })
export const readingMinutes = (body: string) => Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 220))

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

function cleanCover(raw: unknown): BlogCover | null | undefined {
  if (raw === null) return null
  const c = raw as Partial<Record<string, unknown>> | undefined
  if (!c || typeof c !== 'object') return undefined
  if (c.kind === 'site' && typeof c.key === 'string' && /^[a-zA-Z0-9]{1,60}$/.test(c.key)) return { kind: 'site', key: c.key }
  if (c.kind === 'upload') {
    const path = (v: unknown) => typeof v === 'string' && /^\/api\/gallery-image\/[a-z0-9-]{1,80}$/.test(v)
    const width = Number(c.width)
    const height = Number(c.height)
    if (!path(c.src) || !path(c.small) || !(width > 0 && height > 0 && width <= 4000 && height <= 4000)) return undefined
    return { kind: 'upload', src: c.src as string, small: c.small as string, width, height, alt: str(c.alt, 300) }
  }
  return undefined
}

export type PostInput = Partial<Pick<BlogPost, 'slug' | 'title' | 'metaTitle' | 'description' | 'body' | 'relatedTours' | 'status'>> & { cover?: unknown }

/**
 * Valide et fusionne les champs envoyés avec l'article existant (ou un nouvel article).
 * Renvoie un message d'erreur lisible par le client de l'admin.
 */
export async function buildPost(input: PostInput, current: BlogPost | null): Promise<{ post: BlogPost } | { error: string }> {
  const now = new Date().toISOString()
  const base: BlogPost = current ?? {
    id: newId(),
    slug: '',
    title: '',
    metaTitle: '',
    description: '',
    cover: null,
    body: '',
    relatedTours: [],
    status: 'draft',
    publishedAt: null,
    createdAt: now,
    updatedAt: now,
  }
  const next: BlogPost = { ...base, updatedAt: now }
  if (input.title !== undefined) next.title = str(input.title, LIMITS.title)
  if (input.slug !== undefined) next.slug = str(input.slug, LIMITS.slug).toLowerCase()
  if (input.metaTitle !== undefined) next.metaTitle = str(input.metaTitle, LIMITS.metaTitle)
  if (input.description !== undefined) next.description = str(input.description, LIMITS.description)
  if (input.body !== undefined) {
    if (typeof input.body !== 'string' || input.body.length > LIMITS.body) return { error: 'The article text is too long' }
    next.body = input.body.replace(/\r\n/g, '\n').trim()
  }
  if (input.cover !== undefined) {
    const cover = cleanCover(input.cover)
    if (cover === undefined) return { error: 'Invalid cover image' }
    next.cover = cover
  }
  if (input.relatedTours !== undefined) {
    if (!Array.isArray(input.relatedTours)) return { error: 'Invalid related tours' }
    next.relatedTours = [...new Set(input.relatedTours.filter((s): s is string => typeof s === 'string' && SLUG_RE.test(s)))].slice(0, 3)
  }
  if (input.status !== undefined) next.status = input.status === 'published' ? 'published' : 'draft'

  if (!next.title) return { error: 'A title is required' }
  if (!SLUG_RE.test(next.slug)) return { error: 'The web address may only contain lowercase letters, numbers and hyphens' }
  const clash = (await blog.list()).find((p) => p.slug === next.slug && p.id !== next.id)
  if (clash) return { error: `Another article already uses the address /blog/${next.slug}/` }
  if (next.status === 'published') {
    // Mêmes règles que l'audit SEO du build du site (frontend/scripts/seo-audit.mjs) : un article ne doit pas le bloquer.
    const googleTitle = next.metaTitle || next.title
    if (googleTitle.length > LIMITS.metaTitle) return { error: `The Google title is limited to ${LIMITS.metaTitle} characters: shorten it before publishing` }
    const published = (await blog.list()).filter((p) => p.status === 'published' && p.id !== next.id)
    if (published.some((p) => (p.metaTitle || p.title) === googleTitle)) return { error: 'Another published article has the same Google title' }
    if (published.some((p) => p.description === next.description)) return { error: 'Another published article has the same Google description' }
    if (next.description.length < 50) return { error: 'Before publishing, write a Google description of at least 50 characters' }
    if (next.body.length < 300) return { error: 'Before publishing, the article needs some text (300 characters or more)' }
    next.publishedAt ??= now
  }
  return { post: next }
}

/** Clés des photos envoyées pour un article (couverture et images du texte), pour les supprimer avec lui. */
export function uploadedImageKeys(post: BlogPost) {
  const text = `${post.body} ${post.cover?.kind === 'upload' ? `${post.cover.src} ${post.cover.small}` : ''}`
  return [...new Set([...text.matchAll(/\/api\/gallery-image\/(blog-[a-z0-9-]{1,75})/g)].map((m) => m[1]))]
}

export async function removePost(post: BlogPost) {
  await blog.remove(post.id)
  await Promise.all(uploadedImageKeys(post).map((k) => gallery.removeImage(k)))
}

/** Articles d'exemple, ajoutés une seule fois (en brouillon : le client les relit avant de publier). */
export async function seedBlog() {
  if (await flags.get('blog-seeded')) return
  const existing = await blog.list()
  if (existing.length === 0) {
    const now = new Date().toISOString()
    for (const s of seedPosts) {
      await blog.save({ ...s, id: newId(), status: 'draft', publishedAt: null, createdAt: now, updatedAt: now })
    }
  }
  await flags.set('blog-seeded', new Date().toISOString())
}

// --- Reconstruction du site ----------------------------------------------------------------------

type RebuildState = { configured: boolean; scheduledAt: string | null; lastRunAt: string | null; lastStatus: 'ok' | 'error' | null; lastError: string | null }
const rebuild: RebuildState = { configured: Boolean(config.siteRebuild.url), scheduledAt: null, lastRunAt: null, lastStatus: null, lastError: null }
let timer: NodeJS.Timeout | null = null

export const rebuildState = () => ({ ...rebuild })

async function runRebuild() {
  timer = null
  rebuild.scheduledAt = null
  rebuild.lastRunAt = new Date().toISOString()
  try {
    const res = await fetch(config.siteRebuild.url, {
      method: 'POST',
      headers: { ...(config.siteRebuild.body ? { 'Content-Type': 'application/json' } : {}), ...config.siteRebuild.headers },
      body: config.siteRebuild.body || undefined,
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    rebuild.lastStatus = 'ok'
    rebuild.lastError = null
  } catch (e) {
    rebuild.lastStatus = 'error'
    rebuild.lastError = (e as Error).message
    console.error('Reconstruction du site :', (e as Error).message)
  }
}

/**
 * Programme une reconstruction du site après un changement visible (article publié, modifié ou retiré).
 * Les changements rapprochés sont regroupés : une seule reconstruction, SITE_REBUILD_DELAY secondes après le dernier.
 */
export function scheduleRebuild(now = false) {
  if (!rebuild.configured) return
  if (timer) clearTimeout(timer)
  const delay = now ? 0 : config.siteRebuild.delaySeconds * 1000
  rebuild.scheduledAt = new Date(Date.now() + delay).toISOString()
  timer = setTimeout(runRebuild, delay)
  timer.unref()
}
