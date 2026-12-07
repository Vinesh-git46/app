import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { watch as rollupWatch } from 'rollup';
import { build, createInputOptions, outputDirectory, outputOptions } from './build.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 5173);
const development = process.argv.includes('--watch') || process.argv.includes('--dev');
const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
]);
let ready = false;
let watcher;

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    return response.end('Method not allowed');
  }
  if (!ready) {
    response.writeHead(503, { 'Retry-After': '1' });
    return response.end('The application is building. Retry shortly.');
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${host}:${port}`).pathname);
  } catch {
    response.writeHead(400);
    return response.end('Bad request');
  }

  const requestedFile = path.resolve(outputDirectory, `.${pathname}`);
  if (requestedFile !== outputDirectory && !requestedFile.startsWith(`${outputDirectory}${path.sep}`)) {
    response.writeHead(403);
    return response.end('Forbidden');
  }

  let filePath = requestedFile;
  try {
    const details = await stat(filePath);
    if (details.isDirectory()) filePath = path.join(filePath, 'index.html');
  } catch {
    filePath = path.join(outputDirectory, 'index.html');
  }

  try {
    await stat(filePath);
  } catch {
    response.writeHead(404);
    return response.end('Not found');
  }

  response.writeHead(200, {
    'Cache-Control': 'no-store',
    'Content-Type': contentTypes.get(path.extname(filePath)) || 'application/octet-stream',
  });
  if (request.method === 'HEAD') return response.end();
  createReadStream(filePath).pipe(response);
});

server.on('error', (error) => {
  console.error('Node server failed:', error.message);
  process.exitCode = 1;
  void watcher?.close();
});

async function close() {
  await watcher?.close();
  server.close();
}

process.once('SIGINT', () => void close());
process.once('SIGTERM', () => void close());

if (development) {
  watcher = rollupWatch({
    ...(await createInputOptions('development')),
    output: outputOptions,
    watch: { clearScreen: false },
  });
  watcher.on('event', (event) => {
    if (event.code === 'BUNDLE_END') {
      ready = true;
      console.log('Node build ready.');
    } else if (event.code === 'ERROR') {
      console.error('Node build failed:', event.error);
    }
  });
} else {
  await build('production');
  ready = true;
}

server.listen(port, host, () => {
  console.log(`Node app server listening at http://${host}:${port}/`);
});
