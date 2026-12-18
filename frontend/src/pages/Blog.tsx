import { Link } from 'react-router'
import { PageHero } from '../components/PageHero'
import { CtaBand } from '../components/CtaBand'
import { Button } from '../components/Button'
import { BlogCoverImage } from '../components/BlogCover'
import { ArrowRightIcon } from '../components/Icons'
import { images } from '../data/images'
import { siteConfig } from '../data/site'
import { absoluteUrl, useHead } from '../lib/head'
import { formatPostDate, useBlogList, type BlogSummary } from '../lib/blog'

export function Blog() {
  const { posts, loading } = useBlogList()
  const list = posts ?? []

  useHead({
    title: 'Tangier Travel Blog: Guides & Tips',
    description:
      'Practical guides for visiting Tangier and northern Morocco: day trips from Spain, the ferry, hiring a local guide, food, Asilah and Chefchaouen.',
    path: '/blog/',
    image: images.alleyToTheSea,
    preload: { image: images.alleyToTheSea },
    pageType: 'CollectionPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog/' },
    ],
    // Pas d'article publié : page vide, gardée hors de l'index.
    noindex: posts !== null && list.length === 0,
    jsonLd: list.length
      ? [
          {
            '@type': 'Blog',
            '@id': `${absoluteUrl('/blog/')}#blog`,
            name: `${siteConfig.brand.name} travel blog`,
            url: absoluteUrl('/blog/'),
            publisher: { '@id': `${siteConfig.url}/#organization` },
            blogPost: list.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: absoluteUrl(`/blog/${p.slug}/`), datePublished: p.publishedAt })),
          },
        ]
      : undefined,
  })

  const [first, ...rest] = list

  return (
    <>
      <PageHero
        image={images.alleyToTheSea}
        eyebrow="Travel blog"
        height="short"
        title={
          <>
            Tangier travel blog, <em className="font-display-italic">from people who live here</em>
          </>
        }
        text="Honest answers to the questions our guests ask before they come: the ferry from Spain, how to plan a day, when a guide is worth it, and what to eat."
      />

      <section className="py-20 lg:py-28" aria-label="Articles">
        <div className="wrap">
          {loading && <p className="text-ink-soft">Loading articles…</p>}
          {!loading && list.length === 0 && (
            <div className="max-w-2xl">
              <h2 className="display-md">New articles are on their way</h2>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-soft" style={{ fontWeight: 300 }}>
                In the meantime, our ferry guide and FAQ answer the most common questions about visiting Tangier.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button to="/tangier-ferry-guide/" variant="midnight">
                  Ferry guide
                </Button>
                <Button to="/faq/" variant="outline">
                  FAQ
                </Button>
              </div>
            </div>
          )}

          {first && <FeaturedCard post={first} />}

          {rest.length > 0 && (
            <ul className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p, i) => (
                <li key={p.id}>
                  <PostCard post={p} index={i} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <CtaBand />
    </>
  )
}

function PostMeta({ post, tone = 'ink' }: { post: BlogSummary; tone?: 'ink' | 'ivory' }) {
  return (
    <p className={`text-[12px] font-medium uppercase tracking-[0.18em] ${tone === 'ivory' ? 'text-ivory/75' : 'text-ink-mute'}`}>
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>}
      {post.publishedAt && ' · '}
      {post.readingMinutes} min read
    </p>
  )
}

function FeaturedCard({ post }: { post: BlogSummary }) {
  const href = `/blog/${post.slug}/`
  return (
    <article className="reveal group grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <Link to={href} className="img-zoom block overflow-hidden rounded-2xl lg:col-span-7" tabIndex={-1} aria-hidden>
        <BlogCoverImage cover={post.cover} className="aspect-[3/2]" sizes="(min-width: 1024px) 58vw, 100vw" alt="" />
      </Link>
      <div className="lg:col-span-5">
        <span className="eyebrow mb-5">Latest article</span>
        <h2 className="display-md">
          <Link to={href} className="hover:underline hover:decoration-1 hover:underline-offset-[6px]">
            {post.title}
          </Link>
        </h2>
        <div className="mt-4">
          <PostMeta post={post} />
        </div>
        <p className="mt-5 text-[17px] leading-relaxed text-ink-soft" style={{ fontWeight: 300 }}>
          {post.description}
        </p>
        <Link to={href} className="link-line mt-7 inline-flex text-ink" aria-label={`Read the article: ${post.title}`}>
          Read the article
          <ArrowRightIcon size={14} />
        </Link>
      </div>
    </article>
  )
}

export function PostCard({ post, index = 0 }: { post: BlogSummary; index?: number }) {
  const href = `/blog/${post.slug}/`
  return (
    <article className="reveal group flex flex-col" style={{ animationDelay: `${index * 60}ms` } as React.CSSProperties}>
      <Link to={href} className="img-zoom block overflow-hidden rounded-2xl" tabIndex={-1} aria-hidden>
        <BlogCoverImage cover={post.cover} className="aspect-[3/2]" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt="" />
      </Link>
      <div className="mt-5">
        <PostMeta post={post} />
      </div>
      <h3 className="mt-3 text-[1.75rem] leading-tight">
        <Link to={href} className="hover:underline hover:decoration-1 hover:underline-offset-4">
          {post.title}
        </Link>
      </h3>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-soft" style={{ fontWeight: 300 }}>
        {post.description}
      </p>
    </article>
  )
}
