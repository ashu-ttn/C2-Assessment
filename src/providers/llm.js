import { ChatOllama } from '@langchain/ollama';
import { OLLAMA_BASE_URL, OLLAMA_CHAT_MODEL } from '../config/index.js';

let _llm = null;

export function getChatModel() {
  if (!_llm) {
    _llm = new ChatOllama({
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_CHAT_MODEL,
      temperature: 0,
    });
  }
  return _llm;
}

