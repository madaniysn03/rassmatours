/**
 * Blog dans /admin/ : liste des articles, éditeur (Markdown simple avec aperçu), couverture, circuits liés,
 * brouillon / publication, état de la reconstruction du site.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { BlogCoverImage } from '../components/BlogCover'
import { adminApi, type AdminPost, type PostInput, type RebuildState } from '../lib/admin-api'
import { metaTitleOf, siteImages, formatPostDate, type BlogCover } from '../lib/blog'
import { internalLinks, Markdown, plainText } from '../lib/markdown'
import { staticPaths } from '../routes'
import { tours } from '../data/tours'

const GOOGLE_TITLE_MAX = 50
const DESCRIPTION_MIN = 50
const DESCRIPTION_MAX = 160

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')

function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'error' }) {
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`mt-4 max-w-3xl rounded-xl px-4 py-3 text-sm ${tone === 'error' ? 'bg-clay-soft text-clay-deep' : 'bg-sand/70 text-ink-soft'}`}>
      {children}
    </p>
  )
}

export function AdminBlog({ onAuthError }: { onAuthError: (e: unknown) => void }) {
  const [posts, setPosts] = useState<AdminPost[] | null>(null)
  const [rebuild, setRebuild] = useState<RebuildState | null>(null)
  const [editing, setEditing] = useState<AdminPost | 'new' | null>(null)
  const [msg, setMsg] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  const fail = useCallback(
    (e: unknown) => {
      onAuthError(e)
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Something went wrong' })
    },
    [onAuthError],
  )
  const load = useCallback(() => {
    adminApi
      .blog()
      .then((r) => {
        setPosts(r.posts)
        setRebuild(r.rebuild)
      })
      .catch(fail)
  }, [fail])
  useEffect(load, [load])

  const remove = async (p: AdminPost) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.${p.status === 'published' ? ' The page will disappear from the website.' : ''}`)) return
    try {
      const r = await adminApi.deletePost(p.id)
      setRebuild(r.rebuild)
      setPosts((list) => list?.filter((x) => x.id !== p.id) ?? null)
      setMsg({ tone: 'info', text: 'Article deleted.' })
    } catch (e) {
      fail(e)
    }
  }

  if (editing) {
    return (
      <Editor
        initial={editing === 'new' ? null : editing}
        others={posts ?? []}
        onSaved={(saved, rebuildState) => {
          setRebuild(rebuildState)
          setPosts((list) => [saved, ...(list ?? []).filter((p) => p.id !== saved.id)])
        }}
        onClose={() => {
          setEditing(null)
          setMsg(null)
        }}
        onAuthError={onAuthError}
      />
    )
  }

  if (!posts) return msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : <p className="text-ink-soft">Loading articles…</p>

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-soft">
          {posts.length} article{posts.length === 1 ? '' : 's'} · {posts.filter((p) => p.status === 'published').length} published
        </p>
        <Button type="button" variant="midnight" size="sm" onClick={() => setEditing('new')}>
          New article
        </Button>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {rebuild && <RebuildStatus state={rebuild} onChange={setRebuild} onError={fail} />}

      {posts.length === 0 ? (
        <Notice>No articles yet. Write the first one with “New article”.</Notice>
      ) : (
        <ul className="mt-6 space-y-4">
          {posts.map((p) => (
            <li key={p.id} className="flex flex-col gap-4 rounded-2xl bg-paper p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
              <BlogCoverImage cover={p.cover} className="aspect-[3/2] w-full shrink-0 rounded-xl sm:w-40" sizes="160px" alt="" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.status} />
                  <span className="text-[13px] text-ink-mute">
                    {p.status === 'published' ? `Published ${formatPostDate(p.publishedAt)}` : `Last edited ${formatPostDate(p.updatedAt)}`}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-2xl leading-tight">{p.title}</h2>
                <p className="mt-1 truncate text-[13px] text-ink-mute">/blog/{p.slug}/</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="midnight" onClick={() => setEditing(p)}>
                  Edit
                </Button>
                {p.status === 'published' && (
                  <Button href={`/blog/${p.slug}/`} target="_blank" rel="noopener" size="sm" variant="outline">
                    View
                  </Button>
                )}
                <Button type="button" size="sm" variant="outline" className="!text-clay-deep" onClick={() => remove(p)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: AdminPost['status'] }) {
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.14em] ${status === 'published' ? 'bg-midnight text-ivory' : 'bg-sand text-ink-soft'}`}
    >
      {status === 'published' ? 'Published' : 'Draft'}
    </span>
  )
}

function RebuildStatus({ state, onChange, onError }: { state: RebuildState; onChange: (s: RebuildState) => void; onError: (e: unknown) => void }) {
  // Rafraîchit l'état tant qu'une reconstruction est programmée.
  useEffect(() => {
    if (!state.scheduledAt) return
    const wait = Math.max(2000, new Date(state.scheduledAt).getTime() - Date.now() + 3000)
    const t = setTimeout(() => adminApi.blog().then((r) => onChange(r.rebuild)).catch(() => {}), wait)
    return () => clearTimeout(t)
  }, [state.scheduledAt, onChange])

  if (!state.configured) {
    return (
      <Notice>
        Published articles appear on the website immediately. Google-ready pages and the sitemap are updated at the next deployment of the website (automatic
        rebuild is not set up: SITE_REBUILD_URL).
      </Notice>
    )
  }
  const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className="mt-4 flex max-w-3xl flex-wrap items-center gap-3 rounded-xl bg-sand/70 px-4 py-3 text-sm text-ink-soft">
      <span className="flex-1">
        {state.scheduledAt
          ? `Website update scheduled at ${time(state.scheduledAt)} (changes made before then are included).`
          : state.lastStatus === 'error'
            ? `The last website update failed (${state.lastError}). Try again, or contact your developer.`
            : state.lastRunAt
              ? `Website update started at ${time(state.lastRunAt)}; it takes a few minutes.`
              : 'Published articles appear immediately; the website is rebuilt for Google automatically after each change.'}
      </span>
      <button
        type="button"
        className="text-[13px] font-medium text-ink underline-offset-4 hover:underline"
        onClick={() =>
          adminApi
            .rebuildSite()
            .then((r) => onChange(r.rebuild))
            .catch(onError)
        }
      >
        Update the website now
      </button>
    </div>
  )
}

// --- Éditeur -------------------------------------------------------------------------------------

type Draft = {
  title: string
  slug: string
  metaTitle: string
  description: string
  body: string
  cover: BlogCover | null
  relatedTours: string[]
}

const toDraft = (p: AdminPost | null): Draft => ({
  title: p?.title ?? '',
  slug: p?.slug ?? '',
  metaTitle: p?.metaTitle ?? '',
  description: p?.description ?? '',
  body: p?.body ?? '',
  cover: p?.cover ?? { kind: 'site', key: 'alleyToTheSea' },
  relatedTours: p?.relatedTours ?? [],
})

function Editor({
  initial,
  others,
  onSaved,
  onClose,
  onAuthError,
}: {
  initial: AdminPost | null
  others: AdminPost[]
  onSaved: (saved: AdminPost, rebuild: RebuildState) => void
  onClose: () => void
  onAuthError: (e: unknown) => void
}) {
  const [post, setPost] = useState<AdminPost | null>(initial)
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial))
  const [dirty, setDirty] = useState(false)
  // Adresse calculée depuis le titre tant qu'elle n'a pas été modifiée à la main (et jamais pour un article déjà publié).
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)
  const [view, setView] = useState<'write' | 'preview'>('write')
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => {
      const next = { ...d, [key]: value }
      if (key === 'title' && !slugTouched) next.slug = slugify(value as string)
      return next
    })
    setDirty(true)
  }

  // Avertit avant de quitter la page avec des modifications non enregistrées.
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const published = post?.status === 'published'
  const googleTitle = draft.metaTitle || draft.title
  const words = plainText(draft.body).split(' ').filter(Boolean).length

  // Liens internes qui ne mènent à aucune page du site.
  const knownPaths = useMemo(() => new Set([...staticPaths.map((r) => r.path), ...others.map((p) => `/blog/${p.slug}/`)]), [others])
  const brokenLinks = useMemo(() => [...new Set(internalLinks(draft.body).map((l) => l.split(/[?#]/)[0]))].filter((l) => !knownPaths.has(l)), [draft.body, knownPaths])

  const problems = [
    !draft.title.trim() && 'Write a title.',
    googleTitle.length > GOOGLE_TITLE_MAX && `The Google title is ${googleTitle.length} characters: write a shorter Google title (${GOOGLE_TITLE_MAX} max).`,
    draft.description.trim().length < DESCRIPTION_MIN && `Write a Google description (${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters).`,
    draft.body.trim().length < 300 && 'The article needs more text.',
  ].filter((x): x is string => Boolean(x))

  const save = async (status: 'draft' | 'published') => {
    setBusy(true)
    setMsg(null)
    const input: PostInput = { ...draft, status }
    try {
      const r = post ? await adminApi.updatePost(post.id, input) : await adminApi.createPost(input)
      setPost(r.post)
      setDraft(toDraft(r.post))
      setSlugTouched(true)
      setDirty(false)
      onSaved(r.post, r.rebuild)
      const wasPublished = post?.status === 'published'
      setMsg({
        tone: 'info',
        text:
          status === 'published'
            ? wasPublished
              ? 'Changes saved and visible on the website.'
              : 'Published! The article is now on the website.'
            : wasPublished
              ? 'The article is no longer on the website (kept as a draft).'
              : 'Draft saved. It is not visible on the website.',
      })
    } catch (e) {
      onAuthError(e)
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not save the article' })
    } finally {
      setBusy(false)
    }
  }

  const close = () => {
    if (dirty && !window.confirm('Leave without saving your changes?')) return
    onClose()
  }

  /** Insère du Markdown à la position du curseur (ou autour de la sélection). */
  const insert = (before: string, after = '', placeholder = '') => {
    const el = bodyRef.current
    if (!el) return
    const { selectionStart: a, selectionEnd: b, value } = el
    const selected = value.slice(a, b) || placeholder
    const next = value.slice(0, a) + before + selected + after + value.slice(b)
    set('body', next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a + before.length, a + before.length + selected.length)
    })
  }
  const block = (prefix: string, placeholder: string) => {
    const el = bodyRef.current
    const atLineStart = !el || el.selectionStart === 0 || el.value[el.selectionStart - 1] === '\n'
    insert(`${atLineStart ? '' : '\n\n'}${prefix}`, '', placeholder)
  }
  const addLink = () => {
    const url = window.prompt('Link address: a page of the site (e.g. /tours/tangier-walking-tour/) or a full address (https://…)')
    if (url) insert('[', `](${url.trim()})`, 'link text')
  }
  const [uploading, setUploading] = useState(false)
  const addImage = async (file: File) => {
    const alt = window.prompt('Describe the photo (shown under it, and read by Google and screen readers):')
    if (alt === null) return
    setUploading(true)
    try {
      const img = await adminApi.uploadBlogImage(file)
      block(`![${alt.replace(/[[\]]/g, '')}](${img.src} "${img.width}x${img.height}")\n\n`, '')
    } catch (e) {
      onAuthError(e)
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'The photo could not be uploaded' })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <button type="button" onClick={close} className="text-[13px] text-ink-soft underline-offset-4 hover:underline">
        ← All articles
      </button>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h2 className="font-display text-3xl">{post ? 'Edit article' : 'New article'}</h2>
        {post && <StatusBadge status={post.status} />}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Colonne principale : titre, adresse, texte */}
        <div className="flex min-w-0 flex-col gap-5">
          <Field label="Title (shown on the page)" htmlFor="post-title" count={`${draft.title.length}/120`}>
            <input id="post-title" className="field text-lg" value={draft.title} maxLength={120} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Is Tangier worth visiting from southern Spain?" />
          </Field>

          <Field label="Web address" htmlFor="post-slug" hint={published ? 'Changing the address of a published article breaks links to it (and its Google ranking).' : undefined}>
            <div className="flex items-center rounded-xl bg-paper ring-1 ring-line focus-within:ring-2 focus-within:ring-midnight">
              <span className="pl-4 text-sm text-ink-mute">/blog/</span>
              <input
                id="post-slug"
                className="w-full bg-transparent px-1 py-3 text-sm outline-none"
                value={draft.slug}
                maxLength={80}
                onChange={(e) => {
                  setSlugTouched(true)
                  set('slug', slugify(e.target.value) + (e.target.value.endsWith('-') ? '-' : ''))
                }}
                onBlur={() => set('slug', slugify(draft.slug))}
              />
              <span className="pr-4 text-sm text-ink-mute">/</span>
            </div>
          </Field>

          <div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <span className="label !mb-0">Article text</span>
              <div className="flex gap-1 rounded-full bg-paper p-1 ring-1 ring-line" role="tablist">
                {(['write', 'preview'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={view === v}
                    onClick={() => setView(v)}
                    className={`rounded-full px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.12em] ${view === v ? 'bg-midnight text-ivory' : 'text-ink-soft'}`}
                  >
                    {v === 'write' ? 'Write' : 'Preview'}
                  </button>
                ))}
              </div>
            </div>

            {view === 'write' ? (
              <div className="mt-2 overflow-hidden rounded-xl bg-paper ring-1 ring-line focus-within:ring-2 focus-within:ring-midnight">
                <div className="flex flex-wrap gap-1 border-b border-line bg-ivory/60 p-1.5" aria-label="Formatting">
                  <Tool onClick={() => block('## ', 'Section title')} label="Section title">H2</Tool>
                  <Tool onClick={() => block('### ', 'Sub-title')} label="Sub-title">H3</Tool>
                  <Tool onClick={() => insert('**', '**', 'bold text')} label="Bold">
                    <b>B</b>
                  </Tool>
                  <Tool onClick={() => insert('*', '*', 'italic text')} label="Italic">
                    <i>I</i>
                  </Tool>
                  <Tool onClick={addLink} label="Link">Link</Tool>
                  <Tool onClick={() => block('- ', 'List item')} label="Bulleted list">• List</Tool>
                  <Tool onClick={() => block('1. ', 'First step')} label="Numbered list">1. List</Tool>
                  <Tool onClick={() => block('> ', 'A quote or a tip')} label="Quote">“ ”</Tool>
                  <label className={`cursor-pointer rounded-lg px-3 py-1.5 text-[13px] text-ink hover:bg-ink/5 ${uploading ? 'opacity-50' : ''}`}>
                    {uploading ? 'Uploading…' : 'Photo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={uploading}
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        e.target.value = ''
                        if (f) addImage(f)
                      }}
                    />
                  </label>
                </div>
                <textarea
                  ref={bodyRef}
                  id="post-body"
                  aria-label="Article text"
                  className="block min-h-[32rem] w-full resize-y bg-transparent p-4 font-mono text-[14px] leading-relaxed outline-none"
                  value={draft.body}
                  onChange={(e) => set('body', e.target.value)}
                  placeholder={'Start with an introduction paragraph.\n\n## A section title\n\nText of the section, with **bold** words and [a link](/tours/).\n\n- a list item\n- another item'}
                />
              </div>
            ) : (
              <div className="mt-2 min-h-[32rem] rounded-xl bg-paper p-6 ring-1 ring-line sm:p-10">
                <div className="prose-article mx-auto max-w-[42rem]">
                  <h1 className="display-md !text-ink">{draft.title || 'Untitled'}</h1>
                  {draft.description && <p className="lead">{draft.description}</p>}
                  <Markdown source={draft.body} />
                </div>
              </div>
            )}
            <p className="mt-2 text-[13px] text-ink-mute">
              {words} words · about {Math.max(1, Math.round(words / 220))} min read
            </p>
            {brokenLinks.length > 0 && (
              <Notice tone="error">
                These links do not lead to a page of the site: {brokenLinks.join(', ')}. Check the address (it must start with / and match an existing page).
              </Notice>
            )}
            <details className="mt-4 rounded-xl bg-sand/50 p-4 text-sm text-ink-soft">
              <summary className="cursor-pointer font-medium text-ink">How to format the text</summary>
              <ul className="mt-3 space-y-1.5 font-mono text-[13px]">
                <li>## Section title · ### Sub-title</li>
                <li>**bold** · *italic*</li>
                <li>[link text](/tours/tangier-walking-tour/) · [external site](https://example.com)</li>
                <li>- bulleted list item · 1. numbered list item</li>
                <li>&gt; a highlighted quote or tip</li>
                <li>Leave an empty line between paragraphs.</li>
              </ul>
              <p className="mt-3">Links to our tours and to the contact page help Google and turn readers into guests: add one or two in every article.</p>
            </details>
          </div>
        </div>

        {/* Colonne latérale : Google, couverture, circuits, publication */}
        <aside className="flex flex-col gap-6">
          <section className="rounded-2xl bg-paper p-5 shadow-card">
            <h3 className="font-display text-xl">On Google</h3>
            <Field
              label="Google title (optional)"
              htmlFor="post-meta-title"
              count={`${googleTitle.length}/${GOOGLE_TITLE_MAX}`}
              countError={googleTitle.length > GOOGLE_TITLE_MAX}
              hint="Empty = the article title. Put the words people search for first."
            >
              <input id="post-meta-title" className="field text-sm" value={draft.metaTitle} maxLength={GOOGLE_TITLE_MAX} onChange={(e) => set('metaTitle', e.target.value)} />
            </Field>
            <div className="mt-4">
              <Field
                label="Google description (also the introduction)"
                htmlFor="post-description"
                count={`${draft.description.length}/${DESCRIPTION_MAX}`}
                countError={draft.description.length > 0 && draft.description.length < DESCRIPTION_MIN}
              >
                <textarea id="post-description" className="field min-h-24 text-sm" value={draft.description} maxLength={DESCRIPTION_MAX} onChange={(e) => set('description', e.target.value)} />
              </Field>
            </div>
            <div className="mt-4 rounded-xl bg-ivory p-4" aria-label="Google preview">
              <p className="text-[12px] text-ink-mute">rassmatours.com › blog › {draft.slug || '…'}</p>
              <p className="mt-1 text-[17px] leading-snug text-[#1a0dab]">{metaTitleOf(draft) || 'Title'} | Rassma Tours</p>
              <p className="mt-1 text-[13px] leading-snug text-ink-soft">{draft.description || 'Description…'}</p>
            </div>
          </section>

          <CoverPicker cover={draft.cover} onChange={(c) => set('cover', c)} onAuthError={onAuthError} />

          <section className="rounded-2xl bg-paper p-5 shadow-card">
            <h3 className="font-display text-xl">Tours to suggest</h3>
            <p className="mt-1 text-[13px] text-ink-mute">Shown at the end of the article (3 max).</p>
            <ul className="mt-3 space-y-2">
              {tours.map((t) => {
                const checked = draft.relatedTours.includes(t.slug)
                return (
                  <li key={t.slug}>
                    <label className="flex items-start gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={checked}
                        disabled={!checked && draft.relatedTours.length >= 3}
                        onChange={() => set('relatedTours', checked ? draft.relatedTours.filter((s) => s !== t.slug) : [...draft.relatedTours, t.slug])}
                      />
                      {t.shortName}
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="sticky bottom-4 rounded-2xl bg-midnight p-5 text-ivory shadow-card">
            {msg && <p className={`mb-3 rounded-lg px-3 py-2 text-sm ${msg.tone === 'error' ? 'bg-clay-soft text-clay-deep' : 'bg-ivory/10'}`}>{msg.text}</p>}
            {problems.length > 0 && (
              <ul className="mb-3 list-disc space-y-1 pl-5 text-[13px] text-ivory/80">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            <div className="flex flex-col gap-2">
              {published ? (
                <>
                  <Button type="button" variant="light" disabled={busy || problems.length > 0} onClick={() => save('published')}>
                    {busy ? 'Saving…' : 'Save changes'}
                  </Button>
                  <Button type="button" variant="outline-light" size="sm" disabled={busy} onClick={() => window.confirm('Take this article off the website? It stays here as a draft.') && save('draft')}>
                    Unpublish
                  </Button>
                </>
              ) : (
                <>
                  <Button type="button" variant="light" disabled={busy || problems.length > 0} onClick={() => save('published')}>
                    {busy ? 'Saving…' : 'Publish'}
                  </Button>
                  <Button type="button" variant="outline-light" size="sm" disabled={busy || !draft.title.trim()} onClick={() => save('draft')}>
                    Save as draft
                  </Button>
                </>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

function Field({
  label,
  htmlFor,
  hint,
  count,
  countError,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  count?: string
  countError?: boolean
  children: ReactNode
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="label">
          {label}
        </label>
        {count && <span className={`text-[12px] ${countError ? 'font-medium text-clay-deep' : 'text-ink-mute'}`}>{count}</span>}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-[12px] text-ink-mute">{hint}</p>}
    </div>
  )
}

function Tool({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} className="rounded-lg px-3 py-1.5 text-[13px] text-ink hover:bg-ink/5">
      {children}
    </button>
  )
}

/** Couverture : une photo du site (liste) ou une photo envoyée. */
function CoverPicker({ cover, onChange, onAuthError }: { cover: BlogCover | null; onChange: (c: BlogCover) => void; onAuthError: (e: unknown) => void }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const options = useMemo(
    () =>
      Object.entries(siteImages)
        .filter(([, img]) => img.width > img.height)
        .map(([key, img]) => ({ key, label: img.alt.length > 70 ? `${img.alt.slice(0, 68)}…` : img.alt })),
    [],
  )
  const upload = async (file: File) => {
    const alt = window.prompt('Describe the photo (for Google and screen readers):')
    if (!alt?.trim()) return
    setBusy(true)
    setErr('')
    try {
      const img = await adminApi.uploadBlogImage(file)
      onChange({ kind: 'upload', ...img, alt: alt.trim().slice(0, 300) })
    } catch (e) {
      onAuthError(e)
      setErr(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="rounded-2xl bg-paper p-5 shadow-card">
      <h3 className="font-display text-xl">Cover photo</h3>
      <BlogCoverImage cover={cover} className="mt-3 aspect-[3/2] rounded-xl" sizes="340px" alt="" />
      <label htmlFor="post-cover" className="label mt-4">
        Choose a photo of the site
      </label>
      <select
        id="post-cover"
        className="field text-sm"
        value={cover?.kind === 'site' ? cover.key : ''}
        onChange={(e) => e.target.value && onChange({ kind: 'site', key: e.target.value })}
      >
        {cover?.kind === 'upload' && <option value="">Uploaded photo</option>}
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
      <label className={`mt-3 inline-block cursor-pointer text-[13px] font-medium text-ink underline underline-offset-4 ${busy ? 'opacity-50' : ''}`}>
        {busy ? 'Uploading…' : 'or upload your own photo'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) upload(f)
          }}
        />
      </label>
      {cover?.kind === 'upload' && <p className="mt-2 text-[12px] text-ink-mute">“{cover.alt}”</p>}
      {err && <p className="mt-2 text-[13px] text-clay-deep">{err}</p>}
    </section>
  )
}
