/**
 * Blog : articles écrits dans /admin/ et servis par backend-api (/api/blog).
 *
 * - Prérendu (scripts/prerender.mjs) : les articles publiés sont lus dans l'API au build, passés aux pages par
 *   BlogDataContext et copiés dans la page (<script id="blog-data">) pour l'hydratation.
 * - Navigateur : les pages relisent l'API, pour montrer tout de suite un article publié ou modifié après le build.
 */
import { createContext, useContext, useEffect, useState } from 'react'
import { images, type ImageAsset } from '../data/images'
import { apiUrl } from './api'

export type BlogCover =
  | { kind: 'site'; key: string }
  | { kind: 'upload'; src: string; small: string; width: number; height: number; alt: string }

export type BlogSummary = {
  id: string
  slug: string
  title: string
  metaTitle: string
  description: string
  cover: BlogCover | null
  relatedTours: string[]
  status: 'draft' | 'published'
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  readingMinutes: number
}

export type BlogPost = BlogSummary & { body: string }

/** Données du blog connues au rendu initial (prérendu, puis lues dans la page par le navigateur). */
export type BlogData = { posts?: BlogSummary[]; post?: BlogPost }

export const BlogDataContext = createContext<BlogData>({})
export const BLOG_DATA_ID = 'blog-data'

/** Lit les données copiées dans la page prérendue. */
export function readEmbeddedBlogData(): BlogData {
  const el = typeof document !== 'undefined' ? document.getElementById(BLOG_DATA_ID) : null
  if (!el?.textContent) return {}
  try {
    return JSON.parse(el.textContent) as BlogData
  } catch {
    return {}
  }
}

/** Balise <script> des données, sûre dans du HTML (pas de </script> possible). */
export const blogDataScript = (data: BlogData) =>
  `<script id="${BLOG_DATA_ID}" type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`

/** Les titres Google font 50 caractères au plus (la marque est ajoutée : 65 en tout). */
export const metaTitleOf = (p: Pick<BlogSummary, 'title' | 'metaTitle'>) => p.metaTitle || p.title

/** Couverture par défaut et photos du site proposées dans l'admin. */
export const DEFAULT_COVER: ImageAsset = images.alleyToTheSea
export const siteImages = images as Record<string, ImageAsset>

/** Couverture → image affichable : photo du catalogue (avec ses variantes) ou photo envoyée depuis l'admin. */
export type ResolvedCover =
  | { kind: 'site'; image: ImageAsset }
  | { kind: 'upload'; src: string; small: string; smallWidth: number; width: number; height: number; alt: string }

export function resolveCover(cover: BlogCover | null): ResolvedCover {
  if (cover?.kind === 'upload') {
    // Même calcul que prepareImage (admin-api.ts) : version réduite de 400 px de haut et 720 px de large au plus.
    const smallWidth = Math.round(cover.width * Math.min(1, 400 / cover.height, 720 / cover.width))
    return { kind: 'upload', src: apiUrl(cover.src), small: apiUrl(cover.small), smallWidth, width: cover.width, height: cover.height, alt: cover.alt }
  }
  return { kind: 'site', image: (cover?.kind === 'site' && siteImages[cover.key]) || DEFAULT_COVER }
}

/** Image de partage (Open Graph) d'un article, au format attendu par useHead. */
export function shareImage(cover: BlogCover | null): ImageAsset {
  const c = resolveCover(cover)
  return c.kind === 'site' ? c.image : { src: c.src, src900: c.src, alt: c.alt, width: c.width, height: c.height, credit: 'Rassma Tours' }
}

export const formatPostDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''

async function getJson<T>(path: string): Promise<{ status: number; data: T | null }> {
  const res = await fetch(apiUrl(path), { headers: { Accept: 'application/json' } })
  const ok = res.ok && res.headers.get('content-type')?.includes('json')
  return { status: res.status, data: ok ? ((await res.json()) as T) : null }
}

/** Liste des articles publiés : données du prérendu d'abord, puis version à jour de l'API. */
export function useBlogList() {
  const initial = useContext(BlogDataContext).posts ?? null
  const [posts, setPosts] = useState<BlogSummary[] | null>(initial)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    getJson<{ posts: BlogSummary[] }>('/api/blog')
      .then(({ data }) => {
        if (!alive) return
        if (data) setPosts(data.posts)
        else setFailed(true)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])
  return { posts, loading: posts === null && !failed }
}

/**
 * Article : celui du prérendu s'il correspond, puis la version à jour de l'API.
 * `missing` : l'API répond que l'article n'existe pas (ou plus) ; sans réponse de l'API, on garde le prérendu.
 */
export function useBlogPost(slug: string) {
  const data = useContext(BlogDataContext)
  const initial = data.post?.slug === slug ? data.post : null
  const [post, setPost] = useState<BlogPost | null>(initial)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>(initial ? 'ready' : 'loading')
  useEffect(() => {
    let alive = true
    if (data.post?.slug !== slug) {
      setPost(null)
      setState('loading')
    }
    getJson<{ post: BlogPost }>(`/api/blog/${encodeURIComponent(slug)}`)
      .then(({ status, data: res }) => {
        if (!alive) return
        if (res) {
          setPost(res.post)
          setState('ready')
        } else if (status === 404) {
          setPost(null)
          setState('missing')
        } else setState((s) => (s === 'ready' ? s : 'error'))
      })
      .catch(() => alive && setState((s) => (s === 'ready' ? s : 'error')))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])
  return { post, state }
}
