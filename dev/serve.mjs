// Serves the game the way the arcade does, at /play/sandlot/, with a stand-in for the
// arcade's script at /jamma.js. For trying the game and for driving it from a script:
// nothing here ships, and nothing is sent anywhere.
//
//   node dev/serve.mjs            http://127.0.0.1:8170/play/sandlot/?all=on
//   PORT=9000 node dev/serve.mjs
//   HOOKS=my-hooks.js node dev/serve.mjs   adds that file to the end of main.js, so a
//                                          script can reach what the game keeps to itself

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SITE = join(HERE, '..', 'site');
const AT = '/play/sandlot/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const port = Number(process.env.PORT ?? 8170);

// Which file an address is: the stand-in and the figures beside it, or one of the game's own.
function fileAt(path) {
  if (path === '/jamma.js') return join(HERE, 'jamma.js');
  if (path === '/kit.js') return join(HERE, 'kit.js');
  if (!path.startsWith(AT)) return undefined;
  const file = join(SITE, normalize(path.slice(AT.length) || 'index.html'));
  return file.startsWith(SITE + sep) ? file : undefined;
}

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://arcade');
  try {
    const file = fileAt(pathname);
    if (!file) throw new Error('not here');
    let body = await readFile(file);
    if (process.env.HOOKS && pathname === `${AT}js/main.js`) body = Buffer.concat([body, Buffer.from('\n'), await readFile(process.env.HOOKS)]);
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain', 'cache-control': 'no-cache' });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not here');
  }
}).listen(port, '127.0.0.1', () => console.log(`Sandlot, with a stand-in arcade: http://127.0.0.1:${port}${AT}?all=on`));
