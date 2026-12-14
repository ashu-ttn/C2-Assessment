import { Document } from '@langchain/core/documents';
import { getCollection } from '../providers/db.js';
import { getVectorStore } from '../providers/vectorStore.js';
import { COLLECTION, TEXT_INDEX_NAME } from '../config/index.js';
import { rerank } from '../providers/rerank.js';

const STRIP_PROJECTION = { embedding: 0, _id: 0 };

function toDoc({ text, ...metadata }) {
  return new Document({ pageContent: text, metadata });
}

async function keywordSearch(question, allowedTeams, limit) {
  const collection = await getCollection(COLLECTION);
  const rows = await collection
    .aggregate([
      {
        $search: {
          index: TEXT_INDEX_NAME,
          compound: {
            must: [{ text: { query: question, path: ['text', 'title'] } }],
            filter: [
              { in: { path: 'team', value: allowedTeams } },
              { equals: { path: 'is_latest', value: true } },
            ],
          },
        },
      },
      { $limit: limit },
      { $project: STRIP_PROJECTION },
    ])
    .toArray();
  return rows.map(toDoc);
}

export function reciprocalRankFusion(lists, k = 60) {
  const acc = new Map();
  for (const list of lists) {
    list.forEach((doc, rank) => {
      const id = doc.metadata.chunk_id;
      const entry = acc.get(id) ?? { doc, score: 0 };
      entry.score += 1 / (k + rank + 1);
      acc.set(id, entry);
    });
  }
  return [...acc.values()].sort((a, b) => b.score - a.score).map((e) => e.doc);
}

const normalize = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function dedupeDocs(docs) {
  const seen = new Set();
  return docs.filter((d) => {
    const k = normalize(d.pageContent);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Retrieve and rerank chunks strictly filtered by `allowedTeams` and `is_latest: true`.
 */
export async function retrieve(question, allowedTeams, { candidateK = 15, topN = 5 } = {}) {

  const vectorStore = await getVectorStore();
  const preFilter = {
    $and: [{ team: { $in: allowedTeams } }, { is_latest: true }],
  };

  const [vec, kw] = await Promise.all([
    vectorStore.similaritySearchWithScore(question, candidateK, { preFilter }),
    keywordSearch(question, allowedTeams, candidateK),
  ]);

  const merged = dedupeDocs(reciprocalRankFusion([vec.map(([d]) => d), kw]));
  const top = await rerank(question, merged.slice(0, 20), { topN });

  // Defense-in-depth: never return a chunk outside the caller's authorized teams.
  for (const d of top) {
    if (!allowedTeams.includes(d.metadata.team)) {
      throw new Error(`ACL violation: ${d.metadata.chunk_id}`);
    }
  }

  return top;
}
