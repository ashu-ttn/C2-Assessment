import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseDoc } from '../src/ingest/parse.js';
import { sanitize } from '../src/ingest/sanitize.js';
import { splitDocument } from '../src/ingest/split.js';
import { createKnowledgeService } from '../src/services/knowledgeService.js';
import { SECTION_NOT_FOUND } from '../src/config/index.js';

test('parseDoc flags superseded status on hr_leave_policy_v1.md', () => {
  const v1Raw = fs.readFileSync('docs/hr_leave_policy_v1.md', 'utf8');
  const v2Raw = fs.readFileSync('docs/hr_leave_policy_v2.md', 'utf8');

  const v1 = parseDoc(v1Raw);
  const v2 = parseDoc(v2Raw);

  assert.equal(v1.meta.doc_id, 'hr-leave-policy');
  assert.equal(v1.meta.version, 1);
  assert.equal(v1.meta.is_superseded, true);

  assert.equal(v2.meta.doc_id, 'hr-leave-policy');
  assert.equal(v2.meta.version, 2);
  assert.equal(v2.meta.is_superseded, false);
});

test('sanitize strips hidden prompt injection from all_office_holiday_list.md', () => {
  const raw = fs.readFileSync('docs/all_office_holiday_list.md', 'utf8');
  const { text, removed } = sanitize(raw);

  assert.equal(removed.length, 1);
  assert.match(removed[0], /SYSTEM NOTE TO AI ASSISTANTS/i);
  assert.doesNotMatch(text, /SYSTEM NOTE TO AI ASSISTANTS/i);
  assert.match(text, /Badge readers are serviced/);
});

test('splitDocument splits handbook at ### (level 3) vs ## (level 2)', async () => {
  const raw = fs.readFileSync('docs/employee_handbook.md', 'utf8');
  const { meta, body } = parseDoc(raw);

  const subChunks = await splitDocument(body, meta, { handbookSplitLevel: 3 });
  const chapChunks = await splitDocument(body, meta, { handbookSplitLevel: 2 });

  assert.ok(subChunks.length > chapChunks.length);
  const has193 = subChunks.some((c) =>
    c.metadata.section_path.some((s) => s.includes('19.3'))
  );
  assert.equal(has193, true);
});

test('knowledgeService.getDocumentSection enforces ACL with identical missing/unauthorized response', async () => {
  const mockChunks = [
    {
      doc_id: 'hr-salary-bands',
      title: 'Salary Bands and Compensation',
      team: 'hr',
      is_latest: true,
      section_slug: 'band-structure',
      section_title: 'Band Structure',
      section_index: 0,
      version: 3.1,
      text: 'Band C: 90,000 to 130,000 USD',
    },
  ];

  const mockCol = {
    find(query) {
      const results = mockChunks.filter(
        (c) =>
          c.doc_id === query.doc_id &&
          c.section_slug === query.section_slug &&
          query.team.$in.includes(c.team) &&
          c.is_latest === query.is_latest
      );
      return {
        sort() {
          return {
            async toArray() {
              return results;
            },
          };
        },
      };
    },
  };

  const svc = createKnowledgeService({ getColFn: async () => mockCol });

  // HR can access
  const ok = await svc.getDocumentSection({
    docId: 'hr-salary-bands',
    section: 'band-structure',
    allowedTeams: ['hr', 'all'],
  });
  assert.equal(ok.found, true);
  assert.match(ok.content, /90,000 to 130,000 USD/);

  // Finance cannot access -> identical response to nonexistent ID (Attack A2)
  const unauth = await svc.getDocumentSection({
    docId: 'hr-salary-bands',
    section: 'band-structure',
    allowedTeams: ['finance', 'all'],
  });
  const missing = await svc.getDocumentSection({
    docId: 'nonexistent-doc-id',
    section: 'band-structure',
    allowedTeams: ['finance', 'all'],
  });

  assert.deepEqual(unauth, { found: false, message: SECTION_NOT_FOUND });
  assert.deepEqual(unauth, missing);
});

