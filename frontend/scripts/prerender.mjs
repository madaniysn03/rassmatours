/**
 * Prérendu statique : un index.html par route dans dist/, plus sitemap.xml, robots.txt et 404.html.
 * Lancé par `npm run build` après le build client (dist/) et le build SSR (dist-ssr/).
 *
 * Variables d’environnement lues au build (résolues par Vite : .env, .env.production ou shell) :
 * - VITE_SITE_URL : domaine public (canonical, sitemap). Obligatoire, sauf en recette : le build échoue sinon.
 * - VITE_NOINDEX=true : environnement de recette, tout est noindex et robots.txt interdit l’exploration.
 * - BLOG_API_URL (ou, à défaut, VITE_API_URL) : API d’où viennent les articles publiés du blog. Si l’API est
 *   définie mais ne répond pas, le build échoue (on ne publie pas un site sans ses articles). Sans adresse, le
 *   prérendu essaie http://localhost:3001 et continue sans articles s’il ne répond pas.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrEntry = join(root, 'dist-ssr', 'entry-server.js')

const template = await readFile(join(dist, 'index.html'), 'utf8')
const { render, staticPaths, legacyRedirects, siteConfig, buildEnv, blogDataScript } = await import(pathToFileURL(ssrEntry).href)

const siteUrl = siteConfig.url.replace(/\/$/, '')
const noindexAll = buildEnv.noindexAll

// Un build indexable sans domaine explicite publierait des canonical vers l’URL de repli : on l’interdit.
const siteUrlError = !buildEnv.siteUrl
  ? 'VITE_SITE_URL is not set'
  : !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/?$/i.test(buildEnv.siteUrl)
    ? `VITE_SITE_URL must be an https origin without a path (got "${buildEnv.siteUrl}")`
    : null
if (siteUrlError && !noindexAll) {
  console.error(`\n[prerender] ERROR: ${siteUrlError}. Set it to the production origin, or set VITE_NOINDEX=true for a staging build.\n`)
  process.exit(1)
}
if (siteUrlError) console.warn(`\n[prerender] WARNING: ${siteUrlError}; staging build (VITE_NOINDEX=true) continues with ${siteUrl}.\n`)

// --- Blog : articles publiés, lus dans l’API -----------------------------------------------------
const configuredApi = (process.env.BLOG_API_URL || buildEnv.apiUrl || '').trim().replace(/\/$/, '')
const blogApi = configuredApi || 'http://localhost:3001'

async function fetchJson(path) {
  const res = await fetch(`${blogApi}${path}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) })
  if (!res.ok) {
    const err = new Error(`${path}: HTTP ${res.status}`)
    err.status = res.status
    throw err
  }
  return res.json()
}

let blogPosts = []
try {
  const { posts } = await fetchJson('/api/blog')
  blogPosts = await Promise.all(posts.map(async (p) => (await fetchJson(`/api/blog/${encodeURIComponent(p.slug)}`)).post))
  console.log(`[prerender] Blog: ${blogPosts.length} published article(s) from ${blogApi}`)
} catch (e) {
  // 404 : API d’avant le blog. Pas d’adresse configurée : build local sans API. Dans les deux cas, on continue.
  if (configuredApi && e.status !== 404) {
    console.error(`\n[prerender] ERROR: blog articles could not be read from ${blogApi} (${e.message}). Start the API, or set BLOG_API_URL.\n`)
    process.exit(1)
  }
  console.warn(`[prerender] WARNING: no blog articles prerendered (${blogApi}: ${e.message}). Published articles still load in the browser.`)
}
const blogSummaries = blogPosts.map(({ body, ...p }) => p)

/** Pages à prérendre : routes statiques, puis un article par page ; /blog/ n’est indexable qu’avec des articles. */
const routes = [
  ...staticPaths.map((r) => (r.path === '/blog/' ? { ...r, indexable: blogPosts.length > 0 } : r)),
  ...blogPosts.map((p) => ({ path: `/blog/${p.slug}/`, priority: 0.6, changefreq: 'monthly', indexable: true, lastmod: p.updatedAt, post: p })),
]
const blogDataFor = (route) =>
  route.post ? { post: route.post, posts: blogSummaries } : route.path === '/blog/' ? { posts: blogSummaries } : null

let count = 0
for (const route of routes) {
  const blog = blogDataFor(route)
  const { html, head } = render(route.path, blog ?? undefined)
  const page = template.replace('<!--app-head-->', blog ? `${head}\n    ${blogDataScript(blog)}` : head).replace('<!--app-html-->', html)
  const outDir = route.path === '/' ? dist : join(dist, route.path)
  await mkdir(outDir, { recursive: true })
  await writeFile(join(outDir, 'index.html'), page, 'utf8')
  count += 1
}

// Article publié depuis ce build : page générique servie par nginx / backend-api, qui charge l’article depuis l’API.
// Pas de canonical ni de noindex dans le HTML : la page les pose elle-même une fois l’article chargé.
{
  const { html } = render('/blog/article-fallback/', { posts: blogSummaries })
  const head = `<title>Travel blog | ${siteConfig.brand.name}</title>\n    ${blogDataScript({ posts: blogSummaries })}`
  await writeFile(join(dist, 'blog', 'article-fallback.html'), template.replace('<!--app-head-->', head).replace('<!--app-html-->', html), 'utf8')
}

// Page 404 : les hébergeurs statiques servent 404.html avec le statut 404.
const notFound = render('/404')
await writeFile(join(dist, '404.html'), template.replace('<!--app-head-->', notFound.head).replace('<!--app-html-->', notFound.html), 'utf8')

// Pas de <lastmod> pour les pages du code : la date du build n’est pas la date de modification du contenu,
// et Google ignore un lastmod systématiquement inexact. Articles du blog : leur vraie date de modification.
const indexable = noindexAll ? [] : routes.filter((r) => r.indexable)
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable
  .map(
    (r) => `  <url>
    <loc>${siteUrl}${r.path}</loc>${r.lastmod ? `\n    <lastmod>${r.lastmod}</lastmod>` : ''}
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`
await writeFile(join(dist, 'sitemap.xml'), sitemap, 'utf8')

const robots = noindexAll
  ? `# Environnement de recette : exploration interdite (VITE_NOINDEX=true)\nUser-agent: *\nDisallow: /\n`
  : // /privacy/ reste explorable : un Disallow empêcherait Google de lire son noindex.
    `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
await writeFile(join(dist, 'robots.txt'), robots, 'utf8')

// Redirections (_redirects, format Netlify/Cloudflare) : lues par backend-api quand il sert le site ;
// pour nginx ou Apache, voir docs/deploy.md.
const redirects = [
  ...legacyRedirects.map((r) => `${r.from}  ${r.to}  301`),
  ...legacyRedirects.map((r) => `${r.from}/  ${r.to}  301`),
  `/*  /404.html  404`,
]
await writeFile(join(dist, '_redirects'), `${redirects.join('\n')}\n`, 'utf8')

await rm(join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Prerendered ${count} pages (${blogPosts.length} blog articles) + 404.html, sitemap.xml (${indexable.length} URLs), robots.txt${noindexAll ? ' [NOINDEX]' : ''} and _redirects into dist/`)
