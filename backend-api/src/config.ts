/**
 * Configuration lue dans l'environnement (fichier backend-api/.env chargé au démarrage s'il existe).
 */
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const envFile = resolve(root, '.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

const str = (key: string, fallback = '') => (process.env[key] ?? '').trim() || fallback
const num = (key: string, fallback: number) => {
  const n = Number(process.env[key])
  return Number.isFinite(n) && n > 0 ? n : fallback
}

/**
 * Mot de passe de test, utilisé tant que ADMIN_PASSWORD n'est pas défini (même comportement que la version
 * Netlify). NON SÉCURISÉ : définir ADMIN_PASSWORD avant de donner l'accès, ou vider cette constante.
 */
const TEST_PASSWORD = 'admin1234'

const resolvePath = (value: string) => (value ? resolve(root, value) : '')

export const config = {
  port: num('PORT', 3001),
  host: str('HOST', '127.0.0.1'),
  adminPassword: str('ADMIN_PASSWORD') || TEST_PASSWORD,
  usingTestPassword: !str('ADMIN_PASSWORD'),
  sessionSecret: str('ADMIN_SESSION_SECRET'),
  /** PostgreSQL (ex. postgres://user:pass@host:5432/db). Vide : stockage en fichiers dans DATA_DIR. */
  databaseUrl: str('DATABASE_URL'),
  databaseSsl: str('DATABASE_SSL') === '1' || str('DATABASE_SSL') === 'true',
  dataDir: resolvePath(str('DATA_DIR', './data')),
  /** Origines autorisées à appeler l'API depuis le navigateur (site sur un autre domaine que l'API), séparées par des virgules. */
  allowedOrigins: str('ALLOWED_ORIGINS')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean),
  frontendDir: resolvePath(str('FRONTEND_DIR')),
  trustProxy: str('TRUST_PROXY') === '1' || str('TRUST_PROXY') === 'true',
  inquiryRateLimit: num('INQUIRY_RATE_LIMIT', 5),
  /**
   * Reconstruction du site après un changement du blog (les articles sont prérendus en HTML au build du site).
   * URL appelée en POST (webhook de déploiement, ou API Dokploy application.deploy), en-têtes « Nom: valeur »
   * séparés par des « ; », corps JSON optionnel. Vide : pas de reconstruction automatique.
   */
  siteRebuild: {
    url: str('SITE_REBUILD_URL'),
    headers: Object.fromEntries(
      str('SITE_REBUILD_HEADERS')
        .split(';')
        .map((h) => h.split(/:(.*)/s).map((x) => x.trim()))
        .filter(([k, v]) => k && v),
    ) as Record<string, string>,
    body: str('SITE_REBUILD_BODY'),
    delaySeconds: num('SITE_REBUILD_DELAY', 120),
  },
}
