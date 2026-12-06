/* Structural checks on the shipped site: every referenced file exists, the
   manifest is installable, the service worker caches the real shell and no
   leftover dead code or old branding ships. Run with: npm test */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const exists = f => fs.existsSync(path.join(root, f));

const html = read('index.html');
const css = read('assets/app.css');
const app = read('assets/app.js');
const core = read('assets/core.js');
const sw = read('sw.js');
const manifest = JSON.parse(read('manifest.json'));
const source = { html, css, app, core, sw };

test('the files the app needs are present', () => {
  for (const f of ['index.html', 'manifest.json', 'sw.js', 'assets/app.css', 'assets/app.js', 'assets/core.js',
    'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png']) {
    assert.ok(exists(f), `${f} is missing`);
  }
});

test('index.html is a shell that points at files which exist', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta name="viewport" content="width=device-width/);
  assert.match(html, /<title>Counted<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]+">/);
  assert.doesNotMatch(html, /<style/, 'styles belong in assets/app.css');
  assert.doesNotMatch(html, /<script>/, 'behaviour belongs in assets/app.js');

  const refs = [...html.matchAll(/(?:href|src)="([^":#]+)"/g)].map(m => m[1]);
  assert.ok(refs.length >= 4, 'expected stylesheet, scripts, manifest and icon links');
  for (const ref of refs) assert.ok(exists(ref), `index.html references a missing file: ${ref}`);
});

test('manifest is installable', () => {
  assert.equal(manifest.name, 'Counted');
  assert.equal(manifest.short_name, 'Counted');
  assert.ok(manifest.description.length > 20);
  assert.equal(manifest.display, 'standalone');
  assert.match(manifest.start_url, /^\.?\/?$/);
  assert.match(manifest.theme_color, /^#[0-9A-F]{6}$/i);
  assert.match(manifest.background_color, /^#[0-9A-F]{6}$/i);

  const sizes = manifest.icons.map(i => i.sizes);
  assert.ok(sizes.includes('192x192'), 'needs a 192px icon');
  assert.ok(sizes.includes('512x512'), 'needs a 512px icon');
  assert.ok(manifest.icons.some(i => i.purpose === 'maskable'), 'needs a maskable icon');
  for (const icon of manifest.icons) assert.ok(exists(icon.src), `icon missing on disk: ${icon.src}`);
});

test('service worker caches the whole shell', () => {
  const version = sw.match(/const V = '([^']+)'/);
  assert.ok(version, 'cache version constant missing');
  assert.match(version[1], /^[a-z]+-v\d+$/, 'cache version must change with every release');

  const shell = sw.match(/const SHELL = \[([\s\S]*?)\]/);
  assert.ok(shell, 'SHELL list missing');
  const files = [...shell[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of ['index.html', 'assets/app.css', 'assets/app.js', 'assets/core.js', 'manifest.json']) {
    assert.ok(files.includes(f), `${f} is not cached`);
  }
  for (const f of files) {
    if (f === './') continue;
    assert.ok(exists(f), `service worker caches a missing file: ${f}`);
  }
});

test('scripts load in an order where the helpers exist first', () => {
  const coreIdx = html.indexOf('assets/core.js');
  const appIdx = html.indexOf('assets/app.js');
  assert.ok(coreIdx > -1 && appIdx > coreIdx, 'core.js must load before app.js');
  assert.match(app, /CountedCore/);
  assert.match(core, /module\.exports = CountedCore/, 'core must stay unit testable in Node');
});

test('no appearance settings or dead styling ship any more', () => {
  const dead = ['db.ui', 'applyTheme', 'data-accent', 'data-density', 'data-text', 'data-ac=', 'data-dn', 'data-tx', 'data-hp', 'settings('];
  for (const token of dead) {
    for (const [name, text] of Object.entries(source)) {
      assert.ok(!text.includes(token), `${name} still contains ${token}`);
    }
  }
  assert.ok(!css.includes('.sw6'), 'accent swatch styles are gone');
  assert.match(css, /prefers-color-scheme:dark/, 'the theme follows the operating system');
});

test('the app is branded Counted, apart from storage keys already in the wild', () => {
  for (const [name, text] of Object.entries({ html, css, app, sw, manifest: JSON.stringify(manifest) })) {
    assert.ok(!/\bCount It\b/i.test(text), `${name} still says Count It`);
    for (const line of text.split('\n')) {
      if (!/countit/i.test(line)) continue;
      assert.match(line, /LEGACY/, `${name} still refers to the old name: ${line.trim()}`);
    }
  }
  assert.match(html, /<h1 id="ttl">Counted<\/h1>/);
});

test('nothing loads from another origin at runtime', () => {
  for (const [name, text] of Object.entries(source)) {
    assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(text), `${name} fetches a third-party URL`);
  }
});
