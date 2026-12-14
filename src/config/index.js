import { config } from 'dotenv';

config({ quiet: true });

export const PORT = Number(process.env.PORT || 3000);
export const DB_NAME = process.env.MONGODB_ATLAS_DB_NAME;
export const URI = process.env.MONGODB_ATLAS_URI;
export const COLLECTION = process.env.MONGODB_ATLAS_RAG_COLLECTION_NAME;
export const VS_INDEX_NAME = process.env.MONGODB_ATLAS_RAG_VS_INDEX_NAME;
export const TEXT_INDEX_NAME = process.env.MONGODB_ATLAS_RAG_TEXT_INDEX_NAME;
export const TEXT_KEY = process.env.MONGODB_ATLAS_RAG_TEXT_KEY || 'text';
export const EMBEDDING_KEY = process.env.MONGODB_ATLAS_RAG_EMBEDDING_KEY || 'embedding';
export const DIMS = Number(process.env.EMBED_DIMS || 1024);

export const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
export const OLLAMA_CHAT_MODEL = process.env.OLLAMA_CHAT_MODEL || 'llama3.1';
export const OLLAMA_EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || 'mxbai-embed-large';
export const COHERE_API_KEY = process.env.COHERE_API_KEY || '';

export const API_KEYS_COLLECTION = process.env.API_KEYS_COLLECTION || 'api_keys';
export const AUDIT_LOGS_COLLECTION = process.env.AUDIT_LOGS_COLLECTION || 'audit_logs';
export const QUARANTINE_COLLECTION = process.env.QUARANTINE_COLLECTION || 'ingest_quarantine';

export const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
export const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX || 60);

export const NOT_FOUND = "I don't know. I couldn't find that in the documents available to you.";
export const SECTION_NOT_FOUND = 'Document or section not found.';
export const TEAMS = new Set(['hr', 'finance', 'all']);
export const CALLER_TEAMS = new Set(['hr', 'finance', 'general']);

export function getAllowedTeams(team) {
  if (!CALLER_TEAMS.has(team)) {
    throw new Error(`Invalid caller team: ${team}`);
  }
  return team === 'general' ? ['all'] : [team, 'all'];
}
