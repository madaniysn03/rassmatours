/** Appels de /admin/ vers backend-api (cookie de session HttpOnly, en-tête anti-CSRF). */
import { defaultManifest, type GalleryManifest } from './gallery-manifest'
import { apiUrl } from './api'
import type { BlogCover, BlogPost } from './blog'

/** Article tel que l'admin le lit et l'écrit. */
export type AdminPost = Omit<BlogPost, 'readingMinutes'>
export type PostInput = Partial<Pick<AdminPost, 'slug' | 'title' | 'metaTitle' | 'description' | 'body' | 'relatedTours' | 'status'>> & { cover?: BlogCover | null }
export type RebuildState = { configured: boolean; scheduledAt: string | null; lastRunAt: string | null; lastStatus: 'ok' | 'error' | null; lastError: string | null }

export type AdminMessage = {
  id: string
  createdAt: string
  read: boolean
  name: string
  email: string
  phone: string
  tour: string
  date: string
  travelers: string
  message: string
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.method && init.method !== 'GET') headers.set('X-Admin-Request', '1')
  if (init.body && typeof init.body === 'string') headers.set('Content-Type', 'application/json')
  // credentials: include : le cookie de session suit aussi quand l'API est sur api.rassmatours.com.
  const res = await fetch(apiUrl(path), { ...init, headers, credentials: 'include' })
  const isJson = res.headers.get('content-type')?.includes('json')
  const data = isJson ? await res.json() : null
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`)
  if (!isJson) throw new ApiError(500, 'The admin API is not reachable (start backend-api).')
  return data as T
}

export const adminApi = {
  session: () => call<{ signedIn: boolean; configured: boolean }>('/api/admin/session'),
  login: (password: string) => call<{ ok: true }>('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }),
  logout: () => call<{ ok: true }>('/api/admin/logout', { method: 'POST' }),

  messages: () => call<{ messages: AdminMessage[] }>('/api/admin/messages'),
  markRead: (id: string, read: boolean) =>
    call<{ message: AdminMessage }>(`/api/admin/messages/${id}`, { method: 'PATCH', body: JSON.stringify({ read }) }),
  deleteMessage: (id: string) => call<{ ok: true }>(`/api/admin/messages/${id}`, { method: 'DELETE' }),

  /**
   * Galerie de l'admin. Au premier passage, le serveur n'a pas encore de galerie : on l'initialise avec celle
   * du site (src/data/gallery.ts), pour que l'admin et la page Tours partent de la même liste.
   */
  gallery: async () => {
    const { manifest } = await call<{ manifest: GalleryManifest | null }>('/api/admin/gallery')
    if (manifest) return manifest
    const init = await call<{ manifest: GalleryManifest }>('/api/admin/gallery/init', {
      method: 'POST',
      body: JSON.stringify({ items: defaultManifest().items }),
    })
    return init.manifest
  },
  saveGallery: async (items: { id: string; alt: string; row: number }[]) =>
    (await call<{ manifest: GalleryManifest }>('/api/admin/gallery', { method: 'PUT', body: JSON.stringify({ items }) })).manifest,
  deleteGalleryItem: async (id: string) => (await call<{ manifest: GalleryManifest }>(`/api/admin/gallery/${id}`, { method: 'DELETE' })).manifest,
  uploadGalleryImage: (form: FormData) => call<{ manifest: GalleryManifest }>('/api/admin/gallery', { method: 'POST', body: form }),

  blog: () => call<{ posts: AdminPost[]; rebuild: RebuildState }>('/api/admin/blog'),
  createPost: (input: PostInput) => call<{ post: AdminPost; rebuild: RebuildState }>('/api/admin/blog', { method: 'POST', body: JSON.stringify(input) }),
  updatePost: (id: string, input: PostInput) =>
    call<{ post: AdminPost; rebuild: RebuildState }>(`/api/admin/blog/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deletePost: (id: string) => call<{ ok: true; rebuild: RebuildState }>(`/api/admin/blog/${id}`, { method: 'DELETE' }),
  /** Photo d'article, préparée par prepareImage : renvoie ses adresses et dimensions. */
  uploadBlogImage: async (file: File) => {
    const { full, small } = await prepareImage(file)
    const ext = full.blob.type === 'image/webp' ? 'webp' : 'jpg'
    const form = new FormData()
    form.set('file', full.blob, `photo.${ext}`)
    form.set('small', small.blob, `photo-small.${ext}`)
    form.set('width', String(full.width))
    form.set('height', String(full.height))
    return call<{ src: string; small: string; width: number; height: number }>('/api/admin/blog/image', { method: 'POST', body: form })
  },
  rebuildSite: () => call<{ rebuild: RebuildState }>('/api/admin/site-rebuild', { method: 'POST' }),
}

/**
 * Prépare une photo pour la galerie dans le navigateur : orientation corrigée, version pleine
 * (900 px de haut au plus) et réduite (400 px), en WebP (JPEG si le navigateur ne sait pas encoder le WebP).
 */
export async function prepareImage(file: File) {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('This file could not be read. Please use a JPEG, PNG or WebP photo (iPhone HEIC photos must be exported as JPEG).')
  }
  const encode = async (maxHeight: number, maxWidth: number) => {
    const scale = Math.min(1, maxHeight / bitmap.height, maxWidth / bitmap.width)
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
    const toBlob = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q))
    let blob = await toBlob('image/webp', 0.82)
    if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg', 0.85)
    if (!blob) throw new Error('The photo could not be converted.')
    return { blob, width: w, height: h }
  }
  const full = await encode(900, 1600)
  const small = await encode(400, 720)
  bitmap.close()
  return { full, small }
}
