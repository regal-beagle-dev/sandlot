// Builds the arcade's figures for the stand-in, as dev/kit.js, out of the lobby repository
// checked out beside this one, with its packages installed: `node dev/kit.mjs`. Run it
// again when the lobby's figures change. What it makes isn't kept in this repository.

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const LOBBY = process.env.LOBBY ?? join(HERE, '..', '..', 'lobby');

let vite;
try {
  vite = await import(pathToFileURL(createRequire(join(LOBBY, 'package.json')).resolve('vite')).href);
} catch {
  console.error(`The lobby isn't at ${LOBBY} with its packages installed. Check it out beside this repository and run "pnpm install" in it, or say where it is with LOBBY=.`);
  process.exit(1);
}

const made = await mkdtemp(join(tmpdir(), 'sandlot-kit-'));
const entry = join(made, 'entry.ts');
await writeFile(
  entry,
  `import { picture } from ${JSON.stringify(join(LOBBY, 'jamma/avatar/draw'))};
import { figure, gloves, moods, moves, stances, windups } from ${JSON.stringify(join(LOBBY, 'jamma/figure'))};
(globalThis as unknown as { playerKit: unknown }).playerKit = { figure, moves, stances, windups, moods, gloves, picture };
`,
);
await vite.build({
  root: made,
  publicDir: false,
  logLevel: 'warn',
  build: { outDir: HERE, emptyOutDir: false, minify: false, lib: { entry, formats: ['iife'], name: 'playerKit', fileName: () => 'kit.js' } },
});
await rm(made, { recursive: true });
console.log('Built dev/kit.js from', LOBBY);
