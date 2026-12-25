// Junta tudo em um index.html (CSS e JS embutidos). Uso: node tools/build.mjs [--preview saída.html]
// --preview embute também modelos, cenários, fontes e sons: um arquivo só, para mostrar sem servidor.
import { build } from 'esbuild'; import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { createRequire } from 'node:module';
const gi = createRequire(import.meta.url)('@iconify-json/game-icons/icons.json').icons, read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), b64 = f => readFileSync(new URL('../' + f, import.meta.url)).toString('base64');
const html = read('src/index.html'), src = html + read('src/app.js') + read('src/rules.js'), used = new Set(src.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g)); const icons = Object.fromEntries(Object.entries(gi).filter(([k]) => used.has(k) && new RegExp(`['"]${k}['"]`).test(src)).map(([k, v]) => [k, v.body.replace(/fill="[^"]*"/g, '')]));
writeFileSync(new URL('../src/icons.gen.js', import.meta.url), '// gerado por tools/build.mjs a partir de game-icons.net (CC BY 3.0)\nexport const ICONS = ' + JSON.stringify(icons) + ';\n');
const out = await build({ entryPoints: [new URL('../src/app.js', import.meta.url).pathname], bundle: true, minify: !process.argv.includes('--dev'), write: false, format: 'iife', target: ['safari15', 'chrome100'], legalComments: 'none' });
let js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), css = read('src/style.css'), page = (c, j) => html.replace('/*CSS*/', () => c).replace('/*JS*/', () => j).replace(/<i data-i=/g, '<i data-i=');
writeFileSync(new URL('../index.html', import.meta.url), page(css, js));
const i = process.argv.indexOf('--preview'); if (i > 0) {
  const bin = Object.fromEntries(readdirSync(new URL('../assets', import.meta.url)).map(f => [f, b64('assets/' + f)])); css = css.replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
  let p = page(css, 'window.__BIN=' + JSON.stringify(bin) + ';' + js).replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<script>\nif\('serviceWorker'[\s\S]*?<\/script>\n/, ''); writeFileSync(process.argv[i + 1], p); console.log('prévia', (p.length / 1e6).toFixed(1) + ' MB');
}
console.log('index.html', (page(css, js).length / 1e3).toFixed(0) + ' KB', Object.keys(icons).length + ' ícones');
