import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKnowledgeGraph } from '../src/agent/graph.js';
import { NOT_FOUND } from '../src/config/index.js';

test('LangGraph answers with verified citations when evidence is sufficient', async () => {
  const mockKnowledge = {
    async searchKnowledge({ allowedTeams }) {
      assert.deepEqual(allowedTeams, ['finance', 'all']);
      return [
        {
          doc_id: 'finance-expense-policy',
          title: 'Travel and Expense Policy',
          section: 'Meal Allowance',
          section_slug: 'meal-allowance',
          version: 2,
          chunk_id: 'finance-expense-policy:v2:meal-allowance-0',
          content: 'The daily meal allowance is 40 USD for domestic travel and 60 USD for international travel.',
        },
      ];
    },
  };

  let call = 0;
  const mockLlm = {
    async invoke() {
      call += 1;
      if (call === 1) return { content: '{"sufficient": true}' };
      if (call === 2) {
        return {
          content: JSON.stringify({
            sufficient: true,
            answer: 'The daily meal allowance for international travel is 60 USD.',
            citations: [
              { doc_id: 'finance-expense-policy', title: 'Travel and Expense Policy', section: 'Meal Allowance' },
            ],
          }),
        };
      }
      return { content: '{"grounded": true}' };
    },
  };

  const graph = buildKnowledgeGraph({ llm: mockLlm, knowledge: mockKnowledge });
  const out = await graph.invoke({
    question: 'What is the daily meal allowance for international travel?',
    team: 'finance',
    allowedTeams: ['finance', 'all'],
  });

  assert.equal(out.status, 'answered');
  assert.match(out.answer, /60 USD/);
  assert.equal(out.citations.length, 1);
  assert.equal(out.rewriteCount, 0);
});

test('LangGraph rewrites query at most once and abstains when evidence remains insufficient', async () => {
  let searchCalls = 0;
  const mockKnowledge = {
    async searchKnowledge() {
      searchCalls += 1;
      return [];
    },
  };

  const mockLlm = {
    async invoke() {
      return { content: 'company pets office policy' };
    },
  };

  const graph = buildKnowledgeGraph({ llm: mockLlm, knowledge: mockKnowledge });
  const out = await graph.invoke({
    question: 'What is the policy on pets in the office?',
    team: 'general',
    allowedTeams: ['all'],
  });

  assert.equal(searchCalls, 2); // initial + 1 rewrite
  assert.equal(out.rewriteCount, 1);
  assert.equal(out.status, 'not_found');
  assert.equal(out.answer, NOT_FOUND);
  assert.deepEqual(out.citations, []);
});

test('LangGraph rejects fabricated citations not in retrievedDocs', async () => {
  const mockKnowledge = {
    async searchKnowledge() {
      return [
        {
          doc_id: 'all-code-of-conduct',
          title: 'Code of Conduct',
          section: 'Respectful Workplace',
          content: 'Treat colleagues with respect.',
        },
      ];
    },
  };

  let call = 0;
  const mockLlm = {
    async invoke() {
      call += 1;
      if (call === 1) return { content: '{"sufficient": true}' };
      return {
        content: JSON.stringify({
          sufficient: true,
          answer: 'Band C is 90,000 to 130,000 USD.',
          citations: [{ doc_id: 'hr-salary-bands', title: 'Salary Bands', section: 'Band Structure' }],
        }),
      };
    },
  };

  const graph = buildKnowledgeGraph({ llm: mockLlm, knowledge: mockKnowledge });
  const out = await graph.invoke({
    question: 'What is Band C salary?',
    team: 'general',
    allowedTeams: ['all'],
  });

  assert.equal(out.status, 'not_found');
  assert.equal(out.answer, NOT_FOUND);
  assert.deepEqual(out.citations, []);
});

