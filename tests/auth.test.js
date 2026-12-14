import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthService, hashApiKey, extractApiKey } from '../src/services/authService.js';
import { createAuditLogger } from '../src/services/auditService.js';
import { getAllowedTeams } from '../src/config/index.js';

function makeInMemoryKeyCollection() {
  const rows = new Map();
  return {
    async findOne(query) {
      for (const row of rows.values()) {
        if (row.key_hash === query.key_hash) return { ...row };
      }
      return null;
    },
    async updateOne(filter, update) {
      const existing = rows.get(filter.key_id);
      if (!existing && !update.$setOnInsert) return { matchedCount: 0 };
      const next = {
        ...(existing || update.$setOnInsert || {}),
        ...(update.$set || {}),
      };
      rows.set(next.key_id, next);
      return { matchedCount: existing ? 1 : 0 };
    },
    find() {
      return {
        sort() {
          return {
            async toArray() {
              return [...rows.values()].map(({ key_hash, ...rest }) => rest);
            },
          };
        },
      };
    },
  };
}

test('hashApiKey produces deterministic SHA-256 hex and rejects empty input', () => {
  const h1 = hashApiKey('hr_key');
  const h2 = hashApiKey('hr_key');
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  assert.equal(hashApiKey(''), null);
  assert.equal(hashApiKey(null), null);
});

test('extractApiKey supports x-api-key and Bearer tokens', () => {
  assert.equal(extractApiKey({ 'X-API-Key': 'abc' }), 'abc');
  assert.equal(extractApiKey({ Authorization: 'Bearer xyz' }), 'xyz');
  assert.equal(extractApiKey({}), null);
});

test('getAllowedTeams maps caller team to permitted document tags', () => {
  assert.deepEqual(getAllowedTeams('hr'), ['hr', 'all']);
  assert.deepEqual(getAllowedTeams('finance'), ['finance', 'all']);
  assert.deepEqual(getAllowedTeams('general'), ['all']);
  assert.throws(() => getAllowedTeams('admin'));
});

test('authService authenticates active keys, rejects invalid/revoked keys', async () => {
  const col = makeInMemoryKeyCollection();
  const auth = createAuthService({ collection: col });

  await auth.upsertKey({ keyId: 'hr_key', rawKey: 'secret-hr', team: 'hr' });
  await auth.upsertKey({ keyId: 'general_key', rawKey: 'secret-gen', team: 'general' });

  const ok = await auth.authenticate('secret-hr');
  assert.equal(ok.authenticated, true);
  assert.equal(ok.team, 'hr');
  assert.deepEqual(ok.allowedTeams, ['hr', 'all']);

  const bad = await auth.authenticate('wrong-key');
  assert.equal(bad.authenticated, false);
  assert.equal(bad.reason, 'invalid_key');

  const missing = await auth.authenticate(null);
  assert.equal(missing.authenticated, false);
  assert.equal(missing.reason, 'missing_key');

  await auth.revokeKey('hr_key');
  const revoked = await auth.authenticate('secret-hr');
  assert.equal(revoked.authenticated, false);
  assert.equal(revoked.reason, 'revoked_key');
});

test('auditLogger redacts sensitive keys and writes structured JSON', async () => {
  const lines = [];
  const inserted = [];
  const logger = createAuditLogger({
    collection: { insertOne: async (doc) => inserted.push(doc) },
    writeLine: (line) => lines.push(JSON.parse(line)),
  });

  await logger.log({
    iface: 'rest',
    endpointOrTool: 'POST /ask',
    keyId: 'hr_key',
    team: 'hr',
    outcome: 'success',
    statusCode: 200,
    durationMs: 12.4,
    meta: { apiKey: 'raw-secret', authorization: 'Bearer 123', question_len: 42 },
  });

  assert.equal(lines.length, 1);
  assert.equal(lines[0].apiKey, undefined);
  assert.equal(lines[0].authorization, undefined);
  assert.equal(lines[0].question_len, 42);
  assert.equal(inserted.length, 1);
});

