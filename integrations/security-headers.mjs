import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Hashes CSP de todo <script> inline (sem src) do HTML gerado. */
function inlineScriptHashes(html) {
  const hashes = new Set();
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attrs, body] = match;
    if (/\bsrc\s*=/i.test(attrs) || body.length === 0) continue;
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return hashes;
}

/**
 * Pós-build de public/_headers -> dist/_headers:
 * adiciona à CSP os hashes de todo <script> inline do HTML gerado, para a
 * CSP nunca bloquear silenciosamente scripts inline que o Astro/React emitirem.
 * Mesma abordagem do assessloop (integrations/security-headers.mjs), sem
 * placeholder de origem de API.
 */
export default function securityHeaders() {
  return {
    name: 'security-headers',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const headersPath = join(outDir, '_headers');
        let headers;
        try {
          headers = await readFile(headersPath, 'utf8');
        } catch {
          throw new Error('[security-headers] dist/_headers ausente; public/_headers deve existir');
        }
        const cspLine = headers.match(/^\s*Content-Security-Policy:.*$/m)?.[0];
        if (!cspLine) throw new Error('[security-headers] CSP ausente em _headers');
        const csp = cspLine.replace(/^\s*Content-Security-Policy:\s*/, '');
        const scriptSrc = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src '));
        if (!scriptSrc) throw new Error('[security-headers] CSP sem script-src em _headers');
        const allowed = new Set(scriptSrc.split(/\s+/).slice(1));

        const missing = [];
        for (const file of await htmlFiles(outDir)) {
          for (const hash of inlineScriptHashes(await readFile(file, 'utf8'))) {
            if (!allowed.has(hash)) missing.push(hash);
          }
        }
        let final = headers;
        if (missing.length > 0) {
          const extra = [...new Set(missing)].join(' ');
          const withMissing = cspLine.replace('script-src ', `script-src ${extra} `);
          final = headers.replace(cspLine, withMissing);
          logger.info(`CSP: ${new Set(missing).size} hash(es) de scripts inline adicionados do HTML gerado`);
        }
        await writeFile(headersPath, final);
        logger.info('dist/_headers: scripts inline cobertos pela CSP');
      },
    },
  };
}
