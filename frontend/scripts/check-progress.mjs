import assert from 'node:assert/strict';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const { outputFiles } = buildSync({
  absWorkingDir: root,
  entryPoints: ['src/components/ui/ProgressBar.tsx'],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  external: ['react', 'react/jsx-runtime'],
});
const filename = `${root}progress-check.cjs`;
const mod = new Module(filename);
mod.filename = filename;
mod.require = require;
mod._compile(outputFiles[0].text, filename);
const { ProgressBar } = mod.exports;

const render = props => renderToStaticMarkup(React.createElement(ProgressBar, {
  label: 'Question time remaining', progress: 50, ...props,
}));

const defaultBar = render();
assert.match(defaultBar, /role="progressbar"/);
assert.match(defaultBar, /aria-label="Question time remaining"/);
assert.match(defaultBar, /aria-valuemin="0"/);
assert.match(defaultBar, /aria-valuemax="100"/);
assert.match(defaultBar, /aria-valuenow="50"/);
assert.match(defaultBar, /width:50%/);
assert.match(defaultBar, /height:6px/);
assert.match(defaultBar, /bg-yellow/);
assert.match(defaultBar, /motion-reduce:transition-none/);
// A ticking countdown must not create a live-region announcement every second.
assert.doesNotMatch(defaultBar, /aria-live/);

for (const [input, expected] of [[0, 0], [100, 100], [-20, 0], [150, 100], [33.5, 33.5], [NaN, 0], [Infinity, 0], [-Infinity, 0]]) {
  const markup = render({ progress: input });
  assert.ok(markup.includes(`aria-valuenow="${expected}"`));
  assert.ok(markup.includes(`width:${expected}%`));
}

const countdown = render({ valueText: '8 seconds remaining', height: 4, className: 'mb-[30px]', color: 'red' });
assert.match(countdown, /aria-valuetext="8 seconds remaining"/);
assert.match(countdown, /height:4px/);
assert.match(countdown, /mb-\[30px\]/);
assert.match(countdown, /bg-red/);

const category = render({ label: 'Science accuracy', role: 'meter', color: 'gradient', height: 8, progress: 75 });
assert.match(category, /role="meter"/);
assert.match(category, /aria-label="Science accuracy"/);
assert.match(category, /linear-gradient\(90deg,var\(--yellow\),var\(--purple\)\)/);
assert.match(category, /height:8px/);
assert.match(category, /width:75%/);

for (const color of ['yellow', 'purple', 'green', 'red']) {
  assert.ok(render({ color }).includes(`bg-${color}`));
}

console.log('Progress checks passed: labels, value semantics, gradient, colors, sizing, clamping, countdown text, and reduced-motion support.');
