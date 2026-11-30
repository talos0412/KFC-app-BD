import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const root = process.cwd();
const require = createRequire(path.join(root, 'package.json'));
const ts = require('typescript');
const cache = new Map();
function load(file) {
  if (!path.extname(file) || !fs.existsSync(file)) file = ['.ts','.tsx','.json'].map(ext => file + ext).find(fs.existsSync) ?? file;
  if (cache.has(file)) return cache.get(file).exports;
  if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const module = { exports: {} }; cache.set(file, module);
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const localRequire = id => id.startsWith('@/') ? load(path.join(root, 'src', id.slice(2))) : id.startsWith('.') ? load(path.resolve(path.dirname(file), id)) : require(id);
  vm.runInThisContext(`(function(require,module,exports){${source}\n})`, { filename: file })(localRequire, module, module.exports);
  return module.exports;
}
const catalog = load(path.join(root, 'src/lib/kfc/catalog.ts'));
const pricing = load(path.join(root, 'src/lib/kfc/pricing.ts'));
const search = load(path.join(root, 'src/lib/kfc/search.ts'));
const combo = catalog.getProduct('combo-ideal');
const selections = { receta: ['original'], bebida: ['sens-tea'], papas: ['cheddar'], extras: ['papa'] };
assert.equal(pricing.unitCents(combo, selections), 1074);
const lines = [{ key: pricing.lineKey(combo.id, selections), productId: combo.id, selections, quantity: 2 }];
const totals = pricing.computeTotals(lines, 'delivery', 'DEMO10');
assert.equal(totals.subtotalCents, 2148);
assert.equal(totals.foodDiscountCents, 215);
assert.equal(totals.deliveryFeeCents, 150);
assert.equal(totals.totalCents, 2083);
assert.equal(pricing.computeTotals(lines, 'delivery', 'ENVIOGRATIS').totalCents, 2148);
assert.equal(pricing.computeTotals(lines, 'pickup', null).totalCents, 2148);
assert.equal(pricing.computeTotals(lines, 'pickup', 'ENVIOGRATIS').couponApplied, false);
assert.equal(pricing.computeTotals([], 'delivery', null).totalCents, 0);
assert.equal(pricing.computeTotals([{...lines[0], selections: {}, quantity: 1}], 'delivery', 'DEMO10').couponApplied, false);
assert.deepEqual(pricing.sanitizeSelections(combo, { receta: ['original','crispy'], bebida: ['bogus'], extras: ['papa','papa','bogus'] }), { receta: ['original'], extras: ['papa'] });
assert.deepEqual(pricing.sanitizeSelections(combo, { receta: 'original', extras: null }), {});
assert.equal(pricing.missingRequired(combo, {receta:['bogus'], bebida:['bogus']}).length, 2);
assert.notEqual(pricing.lineKey(combo.id, selections), pricing.lineKey(combo.id, {...selections, receta:['crispy']}));
assert.equal(pricing.lineKey(combo.id, {extras:['papa','col']}), pricing.lineKey(combo.id, {extras:['col','papa']}));
assert.equal(pricing.clampQty(-4), 1); assert.equal(pricing.clampQty(90), 20); assert.equal(pricing.clampQty(NaN), 1);
assert.equal(pricing.parseCoupon(' demo10 '), 'DEMO10'); assert.equal(pricing.parseCoupon('INVALID'), null);
assert(search.searchProducts('economico').some(p => p.id === 'combo-economico'));
assert(search.searchProducts('', 'combos').every(p => p.category === 'combos'));
assert.equal(search.searchProducts('producto-inexistente').length, 0);
assert.equal(new Set(catalog.PRODUCTS.map(p=>p.id)).size, catalog.PRODUCTS.length);
assert.equal(catalog.CATEGORIES.length, 14);
for (const category of catalog.CATEGORIES) assert(catalog.productsIn(category.slug).length > 0);
for (const product of catalog.PRODUCTS) { assert(Number.isInteger(product.priceCents) && product.priceCents > 0); assert(catalog.getCategory(product.category)); }
console.log(`PASS: pricing, coupons, quantities, required options, malformed selections, search, ${catalog.PRODUCTS.length} products across 14 categories.`);

// Smoke-render the actual route tree to catch runtime component/import errors.
const React = require('react'); const { renderToString } = require('react-dom/server');
const { RouterProvider, createMemoryHistory } = require('@tanstack/react-router');
const { getRouter } = load(path.join(root, 'src/router.tsx'));
for (const [url, expected] of [['/', 'ordenar hoy'], ['/menu', 'Menú'], ['/menu/combos','Combo Ideal'], ['/buscar?q=economico&categoria=', 'Combo Económico'], ['/carrito','Tu carrito'], ['/cupones','DEMO10'], ['/restaurantes','Quito'], ['/contactos','Contactos'], ['/nosotros','Nosotros'], ['/perfil','Mi cuenta demo'], ['/checkout','Cargando tu pedido'], ['/pedido/DEMO-TEST','Cargando recibo']]) {
  const router = getRouter(); router.update({history: createMemoryHistory({initialEntries:[url]})}); await router.load();
  const html = renderToString(React.createElement(RouterProvider, { router }));
  assert(html.toLowerCase().includes(expected.toLowerCase()), `Missing expected content at ${url}`);
  assert(!html.includes('No pudimos cargar esta vista'), `Error boundary at ${url}`);
  console.log(`PASS: render ${url}`);
}
