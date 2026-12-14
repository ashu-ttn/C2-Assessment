import { MongoDBAtlasVectorSearch } from '@langchain/mongodb';
import { getEmbeddingModel } from './embedding.js';
import { getCollection } from './db.js';
import { VS_INDEX_NAME, TEXT_KEY, EMBEDDING_KEY, COLLECTION } from '../config/index.js';

let _vectorStore = null;

export async function getVectorStore() {
  if (!_vectorStore) {
    const collection = await getCollection(COLLECTION);
    _vectorStore = new MongoDBAtlasVectorSearch(getEmbeddingModel(), {
      collection,
      indexName: VS_INDEX_NAME,
      textKey: TEXT_KEY,
      embeddingKey: EMBEDDING_KEY,
    });
  }
  return _vectorStore;
}
