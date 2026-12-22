import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { ruleBasedScan, aiFallback } from '../src/scanner.js';

test('health endpoint', async () => {
  const response = await request(createApp()).get('/api/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
});

test('rule scanner identifies secret-like source', () => {
  const findings = ruleBasedScan([{ path: 'config.js', content: 'const api_key = "abcdefghijklmnopqrstuvwxyz"' }]);
  assert.ok(findings.some(f => f.title.includes('secret')));
});

test('AI fallback is available without API key', () => {
  const result = aiFallback('eval(userInput)');
  assert.equal(result.source, 'rule-based');
  assert.ok(result.suggestions.length > 0);
});
