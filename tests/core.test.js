const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const page = readFileSync(resolve(__dirname, '../src/app/page.tsx'), 'utf8');

test('les champs d’exercice et de réglages sont reliés à leurs libellés visibles', () => {
  for (const id of ['debate-topic', 'debate-position', 'initial-confidence', 'gemini-key']) {
    assert.ok((new RegExp('<label[^>]*htmlFor="' + id + '"')).test(page), id);
    assert.ok((new RegExp('<(?:input|textarea)[^>]*id="' + id + '"')).test(page), id);
  }
});
