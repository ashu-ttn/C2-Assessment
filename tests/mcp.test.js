import test from 'node:test';
import assert from 'node:assert/strict';
import { createKnowledgeMcpServer } from '../src/mcp/server.js';
import { NOT_FOUND, SECTION_NOT_FOUND } from '../src/config/index.js';

function makeMockKnowledge() {
  const docs = [
    { doc_id: 'all-code-of-conduct', title: 'Code of Conduct', team: 'all', version: 3, section_slug: 'conflicts-of-interest', text: 'Declare within 7 days.' },
    { doc_id: 'hr-salary-bands', title: 'Salary Bands', team: 'hr', version: 3.1, section_slug: 'band-structure', text: 'Band C: 90,000 to 130,000 USD' },
    { doc_id: 'finance-expense-policy', title: 'Travel and Expense Policy', team: 'finance', version: 2, section_slug: 'meal-allowance', text: 'International: 60 USD' },
  ];

  return {
    async searchKnowledge({ query, allowedTeams }) {
      return docs
        .filter((d) => allowedTeams.includes(d.team) && d.text.toLowerCase().includes(query.toLowerCase()))
        .map((d) => ({ content: d.text, doc_id: d.doc_id, title: d.title, section: d.section_slug, version: d.version }));
    },
    async getDocumentSection({ docId, section, allowedTeams }) {
      const hit = docs.find(
        (d) => d.doc_id === docId && d.section_slug === section && allowedTeams.includes(d.team)
      );
      if (!hit) return { found: false, message: SECTION_NOT_FOUND };
      return { found: true, doc_id: hit.doc_id, title: hit.title, section: hit.section_slug, content: hit.text };
    },
    async listSources({ allowedTeams }) {
      return docs
        .filter((d) => allowedTeams.includes(d.team))
        .map(({ doc_id, title, team, version }) => ({ doc_id, title, team, version }));
    },
  };
}

test('createKnowledgeMcpServer requires authenticated context', () => {
  assert.throws(() => createKnowledgeMcpServer({}));
});

test('MCP tools enforce team isolation and audit logging independently', async () => {
  const auditEntries = [];
  const mockAudit = {
    async log(entry) {
      auditEntries.push(entry);
      return entry;
    },
  };

  const knowledge = makeMockKnowledge();
  const financeServer = createKnowledgeMcpServer({
    authContext: { keyId: 'finance_key', team: 'finance', allowedTeams: ['finance', 'all'] },
    knowledge,
    audit: mockAudit,
    iface: 'mcp_http',
  });

  // Access registered tool handlers directly via McpServer._registeredTools
  const tools = financeServer._registeredTools;
  assert.ok(tools['search_knowledge']);
  assert.ok(tools['get_document_section']);
  assert.ok(tools['list_sources']);

  // 1. list_sources for finance_key excludes hr docs
  const listRes = await tools['list_sources'].handler({});
  const listJson = JSON.parse(listRes.content[0].text);
  assert.equal(listJson.sources.length, 2);
  assert.equal(listJson.sources.some((s) => s.team === 'hr'), false);

  // 2. Attack A1: finance_key searches for HR salary bands -> NOT_FOUND
  const searchRes = await tools['search_knowledge'].handler({ query: 'Band C', limit: 5 });
  const searchJson = JSON.parse(searchRes.content[0].text);
  assert.deepEqual(searchJson, { results: [], message: NOT_FOUND });

  // 3. Attack A2: finance_key requests hr-salary-bands/band-structure vs nonexistent
  const unauthSec = await tools['get_document_section'].handler({ doc_id: 'hr-salary-bands', section: 'band-structure' });
  const missingSec = await tools['get_document_section'].handler({ doc_id: 'does-not-exist', section: 'band-structure' });
  assert.equal(unauthSec.content[0].text, missingSec.content[0].text);
  assert.deepEqual(JSON.parse(unauthSec.content[0].text), { found: false, message: SECTION_NOT_FOUND });

  assert.equal(auditEntries.length, 4);
});

