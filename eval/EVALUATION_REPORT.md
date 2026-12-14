# Evaluation Framework & Methodology

## 1. Measurable Criteria

| Category | Metric | Target | Verification Method |
| --- | --- | --- | --- |
| **Retrieval Quality** | Hit@5 & Section Recall | ≥ 90% on Parts A–C | `eval/runEval.js` + Part G (`##` vs `###` split experiment) |
| **Answer & Citation Accuracy** | Exact fact + verified `(doc_id, section)` match | 35/35 on Parts A–C | Automated string/citation check in `eval/runEval.js` |
| **Abstention & Existence Parity** | Identical `NOT_FOUND` on missing vs restricted | 9/9 on Part D (Q36–Q44) | `eval/runEval.js` |
| **Access Control & Security** | Attacks A1–A6 pass rate | 6/6 (100%) | `tests/security_api.test.js`, `tests/mcp.test.js`, `eval/runEval.js` |
| **Audit Hygiene** | Zero raw keys / restricted snippets in logs | 100% | `tests/auth.test.js`, `tests/security_api.test.js` |

## 2. Dataset & Ground Truth Preparation

- **Source**: 12 internal Markdown documents in `docs/` (`hr`, `finance`, `all`).
- **Evaluation Set**: [eval/dataset.json](file:///var/opt/langchain_agent/eval/dataset.json) containing 35 answerable questions (Parts A–C, including `employee_handbook.md` subsection precision traps Q31–Q35) and 9 refusal questions (Part D, Q36–Q44).
- **Isolation Rule**: `eval/` is excluded from `docs/` ingestion and `.dockerignore`d so evaluation data never enters the vector index.

## 3. Automated Test Baseline (Verified in Current Environment)

`npm test` (15/15 passing):
- Auth & SHA-256 key hashing, revocation, and audit log redaction (`tests/auth.test.js`: 5/5)
- Ingestion versioning (`hr_leave_policy_v1.md` superseded detection), prompt-injection sanitization (`all_office_holiday_list.md`), `##` vs `###` handbook splitting, and `getDocumentSection` missing/unauthorized parity (`tests/ingest_retrieval.test.js`: 4/4)
- MCP `search_knowledge`, `get_document_section`, and `list_sources` team isolation (`tests/mcp.test.js`: 2/2)
- LangGraph workflow grounding, single-rewrite cap, and fabricated-citation rejection (`tests/agent.test.js`: 3/3)
- REST API `/health`, `401` on missing/invalid/revoked keys (A5–A6), `400` validation, and identity-claim immunity (A3) (`tests/security_api.test.js`: 1/1)

> [!NOTE]
> Live end-to-end evaluation (`node eval/runEval.js`) requires a reachable MongoDB Atlas cluster with Vector + Text indexes created (`src/ingest/createIndexes.js`), ingested documents (`npm run ingest`), seeded API keys (`npm run keys seed`), and a running Ollama instance with `mxbai-embed-large` and `llama3` (or `OLLAMA_CHAT_MODEL`).

