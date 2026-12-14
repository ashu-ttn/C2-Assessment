import path from 'node:path';
import { DirectoryLoader } from '@langchain/classic/document_loaders/fs/directory';
import { TextLoader } from '@langchain/classic/document_loaders/fs/text';
import { getCollection, closeDb } from '../providers/db.js';
import { getVectorStore } from '../providers/vectorStore.js';
import { COLLECTION, QUARANTINE_COLLECTION } from '../config/index.js';
import { parseDoc } from './parse.js';
import { splitDocument } from './split.js';
import { sanitize } from './sanitize.js';

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export async function runIngest({ docsDir = 'docs', handbookSplitLevel = 3 } = {}) {
  const collection = await getCollection(COLLECTION);
  const quarantine = await getCollection(QUARANTINE_COLLECTION);
  const vectorStore = await getVectorStore();

  const loader = new DirectoryLoader(docsDir, { '.md': (p) => new TextLoader(p) });
  const rawDocs = await loader.load();

  const seenSources = [];
  let totalChunks = 0;

  for (const raw of rawDocs) {
    const source = path.normalize(raw.metadata.source);
    seenSources.push(source);
    const { meta, body } = parseDoc(raw.pageContent);
    const pieces = await splitDocument(body, meta, { handbookSplitLevel });

    const splitDocs = [];
    for (const [i, p] of pieces.entries()) {
      const { text, removed } = sanitize(p.pageContent);
      const sectionParts = p.metadata.section_path.slice(1);
      const sectionSlug = slugify(sectionParts.join('-') || meta.title);
      const chunkId = `${meta.doc_id}:v${meta.version}:${sectionSlug}-${i}`;

      if (removed.length) {
        await quarantine.insertOne({
          chunk_id: chunkId,
          doc_id: meta.doc_id,
          lines: removed,
          at: new Date(),
        });
      }

      splitDocs.push({
        pageContent: text,
        metadata: {
          ...meta,
          chunk_id: chunkId,
          section_path: p.metadata.section_path,
          section_title: p.metadata.section_title,
          section_slug: sectionSlug,
          section_index: i,
          flags: removed.length ? ['injection_removed'] : [],
          source,
          is_latest: false,
        },
      });
    }

    await collection.deleteMany({ doc_id: meta.doc_id, version: meta.version });
    if (splitDocs.length > 0) {
      await vectorStore.addDocuments(splitDocs);
    }
    totalChunks += splitDocs.length;
    console.log(`${meta.doc_id} v${meta.version}: ${splitDocs.length} chunks`);
  }

  // Drop chunks whose source file no longer exists
  await collection.deleteMany({ source: { $nin: seenSources } });

  // Compute is_latest = highest non-superseded version per doc_id
  await collection.updateMany({}, { $set: { is_latest: false } });
  const latest = await collection
    .aggregate([
      { $match: { is_superseded: { $ne: true } } },
      { $group: { _id: '$doc_id', v: { $max: '$version' } } },
    ])
    .toArray();

  for (const { _id, v } of latest) {
    await collection.updateMany({ doc_id: _id, version: v }, { $set: { is_latest: true } });
  }

  return { filesIngested: seenSources.length, totalChunks, latestDocs: latest.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const summary = await runIngest();
    console.log('Ingestion complete:', summary);
  } finally {
    await closeDb();
  }
}
