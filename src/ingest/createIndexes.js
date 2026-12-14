import { getCollection, closeDb } from '../providers/db.js';
import { COLLECTION, VS_INDEX_NAME, TEXT_INDEX_NAME, DIMS, API_KEYS_COLLECTION } from '../config/index.js';

export async function createIndexes() {
  const collection = await getCollection(COLLECTION);

  await collection.createSearchIndex({
    name: VS_INDEX_NAME,
    type: 'vectorSearch',
    definition: {
      fields: [
        { type: 'vector', path: 'embedding', numDimensions: DIMS, similarity: 'cosine' },
        { type: 'filter', path: 'team' },
        { type: 'filter', path: 'is_latest' },
        { type: 'filter', path: 'doc_id' },
        { type: 'filter', path: 'section_slug' },
      ],
    },
  });

  await collection.createSearchIndex({
    name: TEXT_INDEX_NAME,
    definition: {
      mappings: {
        dynamic: false,
        fields: {
          text: { type: 'string' },
          title: { type: 'string' },
          team: { type: 'token' },
          is_latest: { type: 'boolean' },
        },
      },
    },
  });

  await collection.createIndex({ doc_id: 1, section_slug: 1, team: 1, is_latest: 1 });
  await collection.createIndex({ chunk_id: 1 }, { unique: true });

  const keysCol = await getCollection(API_KEYS_COLLECTION);
  await keysCol.createIndex({ key_hash: 1 }, { unique: true });
  await keysCol.createIndex({ key_id: 1 }, { unique: true });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await createIndexes();
    console.log('MongoDB Atlas search and standard indexes created.');
  } finally {
    await closeDb();
  }
}
