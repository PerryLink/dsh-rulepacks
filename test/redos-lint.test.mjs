import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRegexReDoS } from '../scripts/validate-pack.mjs';

test('checkRegexReDoS accepts safe linear-time regex patterns', () => {
  assert.deepEqual(checkRegexReDoS('(?<!\\d)1[3-9]\\d{9}(?!\\d)'), []);
  assert.deepEqual(checkRegexReDoS('^(?:GB|GB/T)\\s+\\d+(?:\\.\\d+)?$'), []);
  assert.deepEqual(checkRegexReDoS('(?:绝密|机密|秘密)\\s*[★*](?:\\s*\\d+\\s*年)?'), []);
});

test('checkRegexReDoS rejects nested quantifiers, duplicate alternations, backrefs, and invalid syntax', () => {
  assert.ok(checkRegexReDoS('(.+)+').length > 0);
  assert.ok(checkRegexReDoS('(a*)*').length > 0);
  assert.ok(checkRegexReDoS('(\\w+){2,}').length > 0);
  assert.ok(checkRegexReDoS('(ab|ab)+').length > 0);
  assert.ok(checkRegexReDoS('(\\w+)\\1+').length > 0);
  assert.ok(checkRegexReDoS('[unclosed').length > 0);
});
