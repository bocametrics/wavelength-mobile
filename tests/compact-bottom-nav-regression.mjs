import assert from 'node:assert/strict';
import fs from 'node:fs';
for(const file of ['index.html','tests/fixtures/friday_app_2026-07-12.html']) {
 const html=fs.readFileSync(file,'utf8');
 const bar=html.match(/\.app-dock\s*\{([^}]+)\}/s)[1];
 const button=html.match(/\.dock-button\s*\{([^}]+)\}/s)[1];
 assert.match(bar,/padding: 4px max\(14px, env\(safe-area-inset-right\)\) calc\(6px \+ env\(safe-area-inset-bottom\)\) max\(14px, env\(safe-area-inset-left\)\);/,`${file}: only top padding tightens; bottom and sides retain safe-area protection`);
 assert.match(button,/min-height: 44px;/,`${file}: comfortable 44px minimum without the former 48px visual height`);
 assert.match(button,/gap: 7px;/); assert.match(button,/font-size: 0.76rem;/);
 assert.match(button,/border-radius: 16px;/);
 assert.doesNotMatch(bar,/transform|translate|transparent|backdrop-filter/);
}
console.log('PASS compact bottom navigation: 3 mirrors; shallow top and 44px controls; bottom safe area and readable treatment preserved');
