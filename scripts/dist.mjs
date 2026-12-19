// Copies the public static site into dist/ for static hosts (Vercel, Netlify, etc.).
import {cp, rm, mkdir} from 'node:fs/promises';
const out = 'dist';
await rm(out, {recursive: true, force: true});
await mkdir(out);
for (const entry of ['index.html', 'style.css', 'brand.js', 'assets', 'js', 'shaders', 'vendor']) {
  await cp(entry, `${out}/${entry}`, {recursive: true});
}
console.log('Static site written to', out);
