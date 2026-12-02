import assert from 'node:assert/strict';
import fs from 'node:fs';
for (const file of ['index.html', 'tests/fixtures/friday_app_2026-07-12.html']) {
  const html = fs.readFileSync(file, 'utf8');
  const css = html.match(/\.app-dock\s*\{([^}]+)\}/s)?.[1];
  assert.ok(css, `${file}: dock CSS exists`);
  for (const [property, value] of [['left','0'], ['right','0'], ['bottom','0'], ['border-radius','0'], ['background','var\\(--surface\\)']]) {
    assert.match(css, new RegExp(`${property}:\\s*${value};`), `${file}: full-width opaque bottom bar ${property}`);
  }
  assert.doesNotMatch(css, /translate|backdrop-filter|transparent|width:\s*min\(/, `${file}: no floating/translucent pill`);
  assert.match(css, /padding:[^;]*env\(safe-area-inset-bottom\)/, `${file}: safe area inside opaque bar`);
  assert.match(css, /border-top:\s*1px solid var\(--border2\)/, `${file}: subtle top divider`);
  assert.match(html, /body\s*\{[^}]*padding-bottom:\s*calc\([^}]*var\(--dock-space\)[^}]*env\(safe-area-inset-bottom\)/s, `${file}: content clearance`);
  assert.match(html, /<\/section>\s*<\/div>\s*<nav class="app-dock"/s, `${file}: viewport bar is outside app container`);
}
console.log('PASS fixed bottom navigation source contracts (3 exact mirrors)');
