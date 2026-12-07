import alias from '@rollup/plugin-alias';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import replace from '@rollup/plugin-replace';
import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import ts from 'typescript';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { rollup } from 'rollup';

const projectRoot = path.resolve(import.meta.dirname, '..');
export const outputDirectory = path.join(projectRoot, 'dist');
const sourceDirectory = path.join(projectRoot, 'src');
const cssEntry = path.join(sourceDirectory, 'index.css');
const indexTemplate = path.join(projectRoot, 'index.html');

function parseEnvFile(content) {
  const values = {};
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }
    values[match[1]] = value;
  }
  return values;
}

async function loadEnvironment() {
  const values = {};
  for (const fileName of ['.env', '.env.local']) {
    const filePath = path.join(projectRoot, fileName);
    if (existsSync(filePath)) Object.assign(values, parseEnvFile(await readFile(filePath, 'utf8')));
  }
  return { ...values, ...process.env };
}

function queryAwareHtmlPlugin() {
  return {
    name: 'node-html-shell',
    async generateBundle() {
      const template = await readFile(indexTemplate, 'utf8');
      const entryMarker = '<!-- node-app-entry -->';
      if (!template.includes(entryMarker)) throw new Error('index.html is missing the Node app entry marker.');
      const runtimeScript = `<script>
(function injectAppAssets() {
  const query = window.location.search;
  const basePath = window.location.pathname.replace(/\\/[^/]*$/, '/');
  const appendQuery = (url) => {
    if (!query || !url || url.includes('?') || url.startsWith('http')) return url;
    const fullUrl = url.startsWith('/') ? basePath + url.slice(1) : basePath + url;
    const parsed = new URL(fullUrl, window.location.origin);
    parsed.search = query;
    return parsed.toString();
  };
  const inject = () => {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = appendQuery('/assets/app.css');
    document.head.appendChild(style);
    const script = document.createElement('script');
    script.type = 'module';
    script.src = appendQuery('/assets/app.js');
    document.body.appendChild(script);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject, { once: true });
  else inject();
  const originalImageSrc = Object.getOwnPropertyDescriptor(Image.prototype, 'src');
  if (originalImageSrc && originalImageSrc.set) {
    Object.defineProperty(Image.prototype, 'src', {
      set(value) { originalImageSrc.set.call(this, appendQuery(value)); },
    });
  }
  const originalFetch = window.fetch;
  window.fetch = function(input, init) {
    if (typeof input === 'string') input = appendQuery(input);
    else if (input instanceof Request) input = new Request(appendQuery(input.url), input);
    return originalFetch(input, init);
  };
})();
</script>`;
      const html = template
        .replace(entryMarker, '')
        .replace('</head>', `${runtimeScript}\n</head>`);
      this.emitFile({ type: 'asset', fileName: 'index.html', source: html });
    },
  };
}

function tailwindCssPlugin() {
  return {
    name: 'tailwind-postcss',
    async transform(source, id) {
      if (id !== cssEntry) return null;
      const result = await postcss([tailwindcss({ base: projectRoot })]).process(source, { from: id, map: false });
      this.emitFile({ type: 'asset', fileName: 'assets/app.css', source: result.css });
      return { code: '', map: { mappings: '' } };
    },
  };
}

function typescriptTransformPlugin() {
  return {
    name: 'typescript-transpile',
    transform(source, id) {
      if (!/\.[cm]?tsx?$/.test(id) || id.includes(`${path.sep}node_modules${path.sep}`)) return null;
      const result = ts.transpileModule(source, {
        fileName: id,
        reportDiagnostics: false,
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.ESNext,
          moduleResolution: ts.ModuleResolutionKind.Bundler,
          jsx: ts.JsxEmit.ReactJSX,
          verbatimModuleSyntax: false,
        },
      });
      return { code: result.outputText };
    },
  };
}

function publicFilesPlugin() {
  return {
    name: 'public-files',
    async buildStart() {
      const publicDirectory = path.join(projectRoot, 'public');
      if (!existsSync(publicDirectory)) return;
      const emitFiles = async (directory, prefix = '') => {
        for (const entry of await readdir(directory, { withFileTypes: true })) {
          const filePath = path.join(directory, entry.name);
          const fileName = path.posix.join(prefix, entry.name);
          if (entry.isDirectory()) await emitFiles(filePath, fileName);
          else this.emitFile({ type: 'asset', fileName, source: await readFile(filePath) });
        }
      };
      await emitFiles(publicDirectory);
    },
  };
}

export async function createInputOptions(mode = 'production') {
  const environment = await loadEnvironment();
  const configured = (name) => environment[`APP_${name}`] ?? '';
  const appEnvironment = {
    DEV: mode === 'development',
    PROD: mode !== 'development',
    MODE: mode,
    API_BASE_URL: configured('API_BASE_URL'),
    ENTRA_CLIENT_ID: configured('ENTRA_CLIENT_ID'),
    ENTRA_TENANT_ID: configured('ENTRA_TENANT_ID'),
    SHAREPOINT_HOSTNAME: configured('SHAREPOINT_HOSTNAME'),
    SHAREPOINT_SITE_PATH: configured('SHAREPOINT_SITE_PATH'),
    AZURE_SEARCH_ENDPOINT: configured('AZURE_SEARCH_ENDPOINT'),
    AZURE_SEARCH_API_KEY: configured('AZURE_SEARCH_API_KEY'),
    AZURE_SEARCH_INDEX: configured('AZURE_SEARCH_INDEX') || 'documents',
    POWER_AUTOMATE_DOC_GEN_URL: configured('POWER_AUTOMATE_DOC_GEN_URL'),
    POWER_AUTOMATE_FLOW_URL: configured('POWER_AUTOMATE_FLOW_URL'),
  };
  const replacements = Object.fromEntries(
    Object.entries(appEnvironment).map(([key, value]) => [`APP_ENV.${key}`, JSON.stringify(value)]),
  );
  Object.assign(replacements, {
    'process.env.NODE_ENV': JSON.stringify(mode === 'development' ? 'development' : 'production'),
  });

  return {
    input: {
      app: path.join(sourceDirectory, 'main.tsx'),
      'auth-redirect': path.join(sourceDirectory, 'auth-redirect.ts'),
    },
    plugins: [
      alias({ entries: [{ find: '@', replacement: sourceDirectory }] }),
      nodeResolve({ browser: true, extensions: ['.mjs', '.js', '.json', '.ts', '.tsx'] }),
      commonjs(),
      json(),
      typescriptTransformPlugin(),
      replace({ preventAssignment: true, ...replacements }),
      tailwindCssPlugin(),
      publicFilesPlugin(),
      queryAwareHtmlPlugin(),
    ],
    onwarn(warning, defaultHandler) {
      if (warning.code === 'THIS_IS_UNDEFINED') return;
      if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return;
      defaultHandler(warning);
    },
  };
}

export const outputOptions = {
  dir: outputDirectory,
  format: 'es',
  sourcemap: false,
  entryFileNames: 'assets/[name].js',
  chunkFileNames: 'assets/[name]-[hash].js',
  assetFileNames: 'assets/[name][extname]',
};

export async function build(mode = 'production') {
  await mkdir(outputDirectory, { recursive: true });
  const bundle = await rollup(await createInputOptions(mode));
  try {
    await bundle.write(outputOptions);
  } finally {
    await bundle.close();
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  await build(process.argv.includes('--dev') ? 'development' : 'production');
}
