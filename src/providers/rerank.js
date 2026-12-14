import { CohereRerank } from '@langchain/cohere';
import { COHERE_API_KEY } from '../config/index.js';

const TOP_N = 5;
const MIN_SCORE = 0.2;

let _reranker = undefined;

function getReranker() {
  if (_reranker === undefined) {
    _reranker = COHERE_API_KEY
      ? new CohereRerank({ apiKey: COHERE_API_KEY, model: 'rerank-v3.5' })
      : null;
  }
  return _reranker;
}

export async function rerank(question, docs, { topN = TOP_N, minScore = MIN_SCORE } = {}) {
  if (!docs.length) return [];
  const reranker = getReranker();
  if (!reranker) return docs.slice(0, topN);

  try {
    const ranked = await reranker.rerank(docs, question, { topN });
    return ranked
      .filter((r) => r.relevanceScore >= minScore)
      .map((r) => docs[r.index])
      .filter(Boolean);
  } catch (err) {
    process.stderr.write(
      JSON.stringify({ level: 'warn', msg: 'cohere_rerank_fallback', error: err.message }) + '\n'
    );
    return docs.slice(0, topN);
  }
}
