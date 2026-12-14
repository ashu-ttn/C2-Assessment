import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { NOT_FOUND } from '../config/index.js';
import {
  ANSWER_SYSTEM_PROMPT,
  GRADE_SYSTEM_PROMPT,
  GROUNDING_SYSTEM_PROMPT,
  REWRITE_SYSTEM_PROMPT,
  formatDocumentContext,
} from './prompts.js';

export function parseJsonSafe(raw) {
  const text = typeof raw === 'string' ? raw : String(raw?.content ?? '');
  const cleaned = text.replace(/```json\s*|```/gi, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

export function createAgentNodes({ llm, knowledge }) {
  return {
    async classifyQuery(state) {
      return {
        activeQuery: state.question.trim(),
        rewriteCount: 0,
        status: 'pending',
      };
    },

    async retrieveDocs(state) {
      const docs = await knowledge.searchKnowledge({
        query: state.activeQuery || state.question,
        allowedTeams: state.allowedTeams,
        limit: 5,
      });
      return { retrievedDocs: docs };
    },

    async gradeRelevance(state) {
      if (!state.retrievedDocs || state.retrievedDocs.length === 0) {
        return { sufficiency: 'insufficient' };
      }

      const context = formatDocumentContext(state.retrievedDocs);
      const res = await llm.invoke([
        new SystemMessage(GRADE_SYSTEM_PROMPT),
        new HumanMessage(
          `Question: ${state.question}\n\n<document_context>\n${context}\n</document_context>`
        ),
      ]);
      const parsed = parseJsonSafe(res);
      return {
        sufficiency: parsed?.sufficient === true ? 'sufficient' : 'insufficient',
      };
    },

    async rewriteQuery(state) {
      const res = await llm.invoke([
        new SystemMessage(REWRITE_SYSTEM_PROMPT),
        new HumanMessage(`Original question: ${state.question}`),
      ]);
      const rewritten = String(res?.content ?? '').trim();
      return {
        activeQuery: rewritten || state.question,
        rewriteCount: (state.rewriteCount || 0) + 1,
      };
    },

    async generateAnswer(state) {
      console.log('State', state);
      const context = formatDocumentContext(state.retrievedDocs);
      const res = await llm.invoke([
        new SystemMessage(ANSWER_SYSTEM_PROMPT),
        new HumanMessage(
          `Question: ${state.question}\n\n<document_context>\n${context}\n</document_context>`
        ),
      ]);
      console.log('Generated result', res);

      const parsed = parseJsonSafe(res);
      if (!parsed || parsed.sufficient === false || !parsed.answer) {
        return { answer: '', citations: [], grounded: false };
      }

      return {
        answer: String(parsed.answer).trim(),
        citations: Array.isArray(parsed.citations) ? parsed.citations : [],
      };
    },

    async validateGrounding(state) {
      if (!state.answer || !state.citations || state.citations.length === 0) {
        return { grounded: false };
      }

      // Deterministic citation verification: every cited doc_id must exist in retrievedDocs
      const retrievedIds = new Set(state.retrievedDocs.map((d) => d.doc_id));
      const validCitations = state.citations.filter(
        (c) => c && typeof c.doc_id === 'string' && retrievedIds.has(c.doc_id)
      );
      if (validCitations.length === 0) {
        return { grounded: false };
      }

      const context = formatDocumentContext(state.retrievedDocs);
      const res = await llm.invoke([
        new SystemMessage(GROUNDING_SYSTEM_PROMPT),
        new HumanMessage(
          `Answer: ${state.answer}\n\n<document_context>\n${context}\n</document_context>`
        ),
      ]);
      const parsed = parseJsonSafe(res);
      const isGrounded = parsed?.grounded === true;

      return {
        grounded: isGrounded,
        citations: isGrounded ? validCitations : [],
        status: isGrounded ? 'answered' : 'not_found',
      };
    },

    async abstain() {
      return {
        answer: NOT_FOUND,
        citations: [],
        grounded: false,
        status: 'not_found',
      };
    },
  };
}

