import { useParams } from 'react-router'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { BlogCoverImage } from '../components/BlogCover'
import { CtaBand } from '../components/CtaBand'
import { TourCard } from '../components/TourCard'
import { Button } from '../components/Button'
import { WhatsAppIcon } from '../components/Icons'
import { getTour, type Tour } from '../data/tours'
import { siteConfig } from '../data/site'
import { absoluteUrl, useHead } from '../lib/head'
import { formatPostDate, metaTitleOf, shareImage, useBlogList, useBlogPost, type BlogPost } from '../lib/blog'
import { Markdown } from '../lib/markdown'
import { whatsappLink } from '../lib/contact-links'
import { NotFound } from './NotFound'
import { PostCard } from './Blog'

export function BlogArticle() {
  const { slug = '' } = useParams()
  const { post, state } = useBlogPost(slug)
  if (state === 'missing') return <NotFound />
  if (!post) return <ArticleLoading failed={state === 'error'} />
  return <Article post={post} />
}

function ArticleLoading({ failed }: { failed: boolean }) {
  useHead({ title: 'Tangier travel blog', description: 'An article from the Rassma Tours travel blog.', path: '/blog/' })
  return (
    <section className="flex min-h-[70svh] items-center bg-midnight-deep text-ivory">
      <div className="wrap pt-24">
        <p className="eyebrow mb-4">Travel blog</p>
        <p className="text-lg text-ivory/80">{failed ? 'This article could not be loaded. Please try again in a moment.' : 'Loading the article…'}</p>
        {failed && (
          <Button to="/blog/" variant="light" className="mt-8">
            All articles
          </Button>
        )}
      </div>
    </section>
  )
}

function Article({ post }: { post: BlogPost }) {
  const path = `/blog/${post.slug}/`
  const image = shareImage(post.cover)
  const { posts } = useBlogList()
  const more = (posts ?? []).filter((p) => p.slug !== post.slug).slice(0, 3)
  const tours = post.relatedTours.map(getTour).filter((t): t is Tour => Boolean(t))

  useHead({
    title: metaTitleOf(post),
    description: post.description,
    path,
    image,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog/' },
      { name: post.title, path },
    ],
    jsonLd: [
      {
        '@type': 'BlogPosting',
        '@id': `${absoluteUrl(path)}#article`,
        headline: post.title,
        description: post.description,
        url: absoluteUrl(path),
        mainEntityOfPage: { '@id': `${absoluteUrl(path)}#webpage` },
        image: { '@type': 'ImageObject', url: absoluteUrl(image.src), width: image.width, height: image.height },
        ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
        dateModified: post.updatedAt,
        inLanguage: siteConfig.lang,
        author: { '@id': `${siteConfig.url}/#organization` },
        publisher: { '@id': `${siteConfig.url}/#organization` },
        isPartOf: { '@id': `${absoluteUrl('/blog/')}#blog` },
      },
    ],
  })

  return (
    <>
      <section className="relative flex min-h-[58svh] items-end overflow-hidden bg-midnight-deep text-ivory lg:min-h-[64svh]">
        <BlogCoverImage cover={post.cover} priority fill sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-midnight-deep/92 via-midnight-deep/45 to-midnight-deep/25" />
        <div className="wrap relative pb-14 pt-40 sm:pb-16 lg:pb-20">
          <div className="enter" style={{ '--enter-delay': '80ms' } as React.CSSProperties}>
            <Breadcrumbs tone="ivory" items={[{ label: 'Home', to: '/' }, { label: 'Blog', to: '/blog/' }, { label: 'Article' }]} />
          </div>
          <h1 className="enter display-lg mt-6 max-w-4xl" style={{ '--enter-delay': '160ms' } as React.CSSProperties}>
            {post.title}
          </h1>
          <p className="enter mt-6 text-[12px] font-medium uppercase tracking-[0.18em] text-ivory/75" style={{ '--enter-delay': '240ms' } as React.CSSProperties}>
            By {siteConfig.brand.name}
            {post.publishedAt && (
              <>
                {' · '}
                <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
              </>
            )}
            {' · '}
            {post.readingMinutes} min read
          </p>
        </div>
      </section>

      <article className="py-16 lg:py-24">
        <div className="wrap">
          <div className="prose-article mx-auto max-w-[42rem]">
            <p className="lead">{post.description}</p>
            <Markdown source={post.body} />
          </div>

          <aside className="mx-auto mt-16 max-w-[42rem] rounded-2xl bg-paper p-7 ring-1 ring-line sm:p-9" aria-label="Plan your trip">
            <p className="eyebrow mb-4">Plan your trip</p>
            <p className="font-display text-3xl leading-tight">Questions about your own trip? Ask a local.</p>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft" style={{ fontWeight: 300 }}>
              Tell us your dates, your ferry times if you come from Spain, and what you would like to see. {siteConfig.contact.responseTime}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button to="/contact/" variant="midnight">
                Plan my trip
              </Button>
              <Button href={whatsappLink(`Hello Rassma Tours, I just read "${post.title}" and I have a question.`)} target="_blank" rel="noopener noreferrer" variant="outline">
                <WhatsAppIcon size={16} />
                WhatsApp
              </Button>
            </div>
          </aside>
        </div>
      </article>

      {tours.length > 0 && (
        <section className="bg-paper py-20 lg:py-24" aria-labelledby="article-tours">
          <div className="wrap">
            <span className="eyebrow mb-5">Tours mentioned in this article</span>
            <h2 id="article-tours" className="display-md">
              Explore Tangier with a local guide
            </h2>
            <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {tours.map((t, i) => (
                <TourCard key={t.slug} tour={t} index={i} layout="landscape" />
              ))}
            </div>
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section className="py-20 lg:py-24" aria-labelledby="more-articles">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="more-articles" className="display-md">
                More from the blog
              </h2>
              <Button to="/blog/" variant="outline" size="sm">
                All articles
              </Button>
            </div>
            <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((p, i) => (
                <li key={p.id}>
                  <PostCard post={p} index={i} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CtaBand />
    </>
  )
}
