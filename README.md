# Secure Knowledge Assistant

A security-first, document-grounded internal AI assistant built with **Node.js (ESM)**, **LangChain**, **LangGraph (`@langchain/langgraph`)**, **Model Context Protocol (`@modelcontextprotocol/sdk`)**, **MongoDB Atlas** (`$vectorSearch` + `$search`), and **Ollama** (`llama3` + `mxbai-embed-large`).

## Architecture Overview

- **Shared Core Services**:
  - `src/services/authService.js`: SHA-256 hashed API key authentication and team resolution (`hr`, `finance`, `general`).
  - `src/services/auditService.js`: Structured JSON audit logging (stdout/stderr + MongoDB `audit_logs`) with automatic secret redaction.
  - `src/services/knowledgeService.js`: Team-filtered `searchKnowledge`, `getDocumentSection` (single-query ACL parity), and `listSources`.
  - `src/retrieval/retrieval.js`: Pre-filtered hybrid search (vector + keyword) with RRF fusion, deduplication, and optional Cohere reranking.
- **LangGraph Agent** (`src/agent/graph.js`): Deterministic-first `StateGraph` (`classifyQuery` -> `retrieveDocs` -> `gradeRelevance` -> max 1 `rewriteQuery` -> `generateAnswer` -> `validateGrounding` -> `abstain`).
- **Interfaces**:
  - **REST API** (`server.js`): `POST /ask`, `GET /health`, `ALL /mcp` (Streamable HTTP).
  - **MCP Server** (`src/mcp/stdio.js` & `src/mcp/http.js`): Exposes `search_knowledge`, `get_document_section`, and `list_sources` over both `stdio` and Streamable HTTP.

## Setup & Configuration

1. Copy `.env.example` to `.env` and populate `MONGODB_ATLAS_URI`, `OLLAMA_BASE_URL`, `OLLAMA_CHAT_MODEL`, and optional `COHERE_API_KEY`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Ensure Ollama models are available:
   ```bash
   ollama pull mxbai-embed-large
   ollama pull llama3
   ```
4. Create MongoDB Atlas search & standard indexes:
   ```bash
   node src/ingest/createIndexes.js
   ```
5. Seed hashed API keys (`hr_key`, `finance_key`, `general_key`):
   ```bash
   npm run keys seed
   ```
6. Ingest `docs/*.md`:
   ```bash
   npm run ingest
   ```

## Running Locally

- **REST API + Streamable HTTP MCP (`/ask`, `/mcp`, `/health`)**:
  ```bash
  npm start
  ```
- **MCP `stdio` Server** (for Claude Desktop / local MCP clients):
  ```bash
  MCP_API_KEY=<your_key> npm run mcp:stdio
  ```

## Docker Deployment

```bash
docker compose up --build -d
curl http://localhost:3000/health
```

## Testing & Evaluation

- Run unit and integration tests (no external DB/LLM required):
  ```bash
  npm test
  ```
- Run live end-to-end evaluation against a running server:
  ```bash
  node eval/runEval.js
  ```

