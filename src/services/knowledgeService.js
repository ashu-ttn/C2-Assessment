import { getCollection } from '../providers/db.js';
import { COLLECTION, SECTION_NOT_FOUND } from '../config/index.js';
import { retrieve } from '../retrieval/retrieval.js';
import { slugify } from '../ingest/runIngest.js';

function formatCitation(meta) {
  const sectionPath = Array.isArray(meta.section_path) ? meta.section_path.slice(1) : [];
  const section = sectionPath.length ? sectionPath.join(' > ') : meta.section_title || meta.title;
  return {
    doc_id: meta.doc_id,
    title: meta.title,
    section,
    section_slug: meta.section_slug,
    version: meta.version,
    chunk_id: meta.chunk_id,
  };
}

/**
 * Create the shared knowledge service used by both MCP tools and LangGraph/REST.
 * Accepts optional dependencies for deterministic unit testing.
 */
export function createKnowledgeService({ retrieveFn = retrieve, getColFn = null } = {}) {
  const getCol = async () => (getColFn ? getColFn() : getCollection(COLLECTION));

  return {
    async searchKnowledge({ query, allowedTeams, limit = 5 }) {
      const docs = await retrieveFn(query, allowedTeams, { topN: limit });
      return docs.map((d) => ({
        content: d.pageContent,
        ...formatCitation(d.metadata),
      }));
    },

    /**
     * Retrieve a specific document section using a single pre-filtered query.
     * Returns identical { found: false, message: SECTION_NOT_FOUND } for both
     * nonexistent and unauthorized resources to prevent existence/timing leakage.
     */
    async getDocumentSection({ docId, section, allowedTeams }) {
      const col = await getCol();
      const sectionSlug = slugify(section);
      const chunks = await col
        .find(
          {
            doc_id: docId,
            section_slug: sectionSlug,
            team: { $in: allowedTeams },
            is_latest: true,
          },
          { projection: { _id: 0, embedding: 0 } }
        )
        .sort({ section_index: 1 })
        .toArray();

      if (!chunks || chunks.length === 0) {
        return { found: false, message: SECTION_NOT_FOUND };
      }

      for (const c of chunks) {
        if (!allowedTeams.includes(c.team)) {
          return { found: false, message: SECTION_NOT_FOUND };
        }
      }

      const first = chunks[0];
      return {
        found: true,
        doc_id: first.doc_id,
        title: first.title,
        section: first.section_title || section,
        section_slug: first.section_slug,
        version: first.version,
        content: chunks.map((c) => c.text).join('\n\n'),
      };
    },

    async listSources({ allowedTeams }) {
      const col = await getCol();
      const docs = await col
        .aggregate([
          { $match: { team: { $in: allowedTeams }, is_latest: true } },
          {
            $group: {
              _id: '$doc_id',
              doc_id: { $first: '$doc_id' },
              title: { $first: '$title' },
              team: { $first: '$team' },
              version: { $first: '$version' },
              date: { $first: '$date' },
            },
          },
          { $project: { _id: 0 } },
          { $sort: { doc_id: 1 } },
        ])
        .toArray();
      return docs;
    },
  };
}

export const knowledgeService = createKnowledgeService();

