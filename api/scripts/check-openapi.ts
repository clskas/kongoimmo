/**
 * Vérifie que docs/api/openapi.yaml couvre toutes les routes Express implémentées.
 * Exécution : npm run docs:check (depuis api/)
 */
import fs from 'fs';
import path from 'path';
import { parse as parseYaml } from 'yaml';

const ROOT = path.resolve(__dirname, '../..');
const OPENAPI_PATH = path.join(ROOT, 'docs/api/openapi.yaml');
const ROUTES_DIR = path.join(__dirname, '../src/routes');
const INDEX_PATH = path.join(__dirname, '../src/index.ts');

/** Montages app.use('/prefix', router) depuis index.ts */
const MOUNT_RE = /app\.use\(\s*['"]([^'"]+)['"]\s*,/g;
/** Routes router.METHOD('/path' depuis fichiers routes */
const ROUTER_RE = /router\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/g;
/** Route directe app.get('/path' */
const APP_GET_RE = /app\.get\(\s*['"]([^'"]+)['"]/g;

function normalizePath(p: string): string {
  let out = p.replace(/\{([^}]+)\}/g, ':$1');
  if (out.length > 1 && out.endsWith('/')) out = out.slice(0, -1);
  return out;
}

function normalizeOpenApiPath(p: string): string {
  return normalizePath(p);
}

function normalizeExpressPath(mount: string, route: string): string {
  const base = mount.endsWith('/') ? mount.slice(0, -1) : mount;
  const sub = route.startsWith('/') ? route : `/${route}`;
  const full = base === '' ? sub : `${base}${sub}`;
  return normalizePath(full.replace(/\/+/g, '/'));
}

function loadOpenApiPaths(): Set<string> {
  const doc = parseYaml(fs.readFileSync(OPENAPI_PATH, 'utf8')) as { paths?: Record<string, unknown> };
  const paths = new Set<string>();
  for (const p of Object.keys(doc.paths ?? {})) {
    paths.add(normalizeOpenApiPath(p));
  }
  return paths;
}

function loadExpressRoutes(): { method: string; path: string }[] {
  const indexSrc = fs.readFileSync(INDEX_PATH, 'utf8');
  const mounts: { prefix: string; file: string }[] = [];

  let m: RegExpExecArray | null;
  const mountEntries = [...indexSrc.matchAll(MOUNT_RE)];
  const importMap = new Map<string, string>();
  for (const line of indexSrc.split('\n')) {
    const imp = line.match(/import\s+(\w+)\s+from\s+'\.\/routes\/([^']+)'/);
    if (imp) importMap.set(imp[1], imp[2]);
  }

  for (const match of mountEntries) {
    const prefix = match[1];
    const line = match.input?.slice(match.index ?? 0, (match.index ?? 0) + 120) ?? '';
    const varMatch = line.match(/app\.use\(\s*['"][^'"]+['"]\s*,\s*(\w+)/);
    if (varMatch) {
      const file = importMap.get(varMatch[1]);
      if (file) mounts.push({ prefix, file });
    }
  }

  const routes: { method: string; path: string }[] = [];

  for (const mg of indexSrc.matchAll(APP_GET_RE)) {
    routes.push({ method: 'get', path: normalizeExpressPath('', mg[1]) });
  }

  for (const { prefix, file } of mounts) {
    const filePath = path.join(ROUTES_DIR, `${file}.ts`);
    if (!fs.existsSync(filePath)) continue;
    const src = fs.readFileSync(filePath, 'utf8');
    for (const rm of src.matchAll(ROUTER_RE)) {
      routes.push({
        method: rm[1].toLowerCase(),
        path: normalizeExpressPath(prefix, rm[2]),
      });
    }
  }

  return routes;
}

function main(): void {
  if (!fs.existsSync(OPENAPI_PATH)) {
    console.error('❌ Fichier introuvable:', OPENAPI_PATH);
    process.exit(1);
  }

  const openapiPaths = loadOpenApiPaths();
  const expressRoutes = loadExpressRoutes();

  const missing: string[] = [];
  const extra: string[] = [];

  for (const r of expressRoutes) {
    if (!openapiPaths.has(r.path)) {
      missing.push(`${r.method.toUpperCase()} ${r.path}`);
    }
  }

  const expressPathSet = new Set(expressRoutes.map((r) => r.path));
  for (const p of openapiPaths) {
    if (p.startsWith('/api/docs')) continue;
    if (!expressPathSet.has(p)) {
      extra.push(p);
    }
  }

  console.log(`OpenAPI paths: ${openapiPaths.size}`);
  console.log(`Express routes: ${expressRoutes.length}`);

  if (missing.length > 0) {
    console.error('\n❌ Routes Express sans entrée OpenAPI:');
    missing.forEach((x) => console.error('  -', x));
  }

  if (extra.length > 0) {
    console.warn('\n⚠️  Chemins OpenAPI sans route Express (peut être intentionnel):');
    extra.forEach((x) => console.warn('  -', x));
  }

  if (missing.length > 0) {
    console.error('\nSynchronisez docs/api/openapi.yaml avec les routes dans api/src/');
    process.exit(1);
  }

  console.log('\n✅ docs:check — OpenAPI couvre toutes les routes Express.');
}

main();
