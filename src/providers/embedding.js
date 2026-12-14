import { OllamaEmbeddings } from '@langchain/ollama';
import { OLLAMA_BASE_URL, OLLAMA_EMBED_MODEL } from '../config/index.js';

let _instance = null;

export function getEmbeddingModel() {
  if (!_instance) {
    _instance = new OllamaEmbeddings({
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_EMBED_MODEL,
    });
  }
  return _instance;
}

export async function getEmbeddings(text) {
  return getEmbeddingModel().embedQuery(text);
}
