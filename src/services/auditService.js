import { randomUUID } from 'node:crypto';
import { getCollection } from '../providers/db.js';
import { AUDIT_LOGS_COLLECTION } from '../config/index.js';

const SENSITIVE_KEYS = /api[_-]?key|authorization|secret|token|password|cookie/i;

/**
 * Redact any accidental sensitive fields from an audit metadata object.
 */
function sanitizeMeta(meta = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_KEYS.test(k)) continue;
    clean[k] = v;
  }
  return clean;
}

/**
 * Create an audit logger bound to an optional MongoDB collection.
 * Accepts a custom collection/writer for unit testing without DB connectivity.
 */
export function createAuditLogger({ collection = null, writeLine = null } = {}) {
  const emit =
    writeLine ??
    ((line) => {
      // MCP stdio uses stdout for JSON-RPC framing; route structured logs to stderr in stdio mode.
      const stream = process.env.MCP_TRANSPORT === 'stdio' ? process.stderr : process.stdout;
      stream.write(`${line}\n`);
    });

  return {
    async log({
      requestId = randomUUID(),
      iface,
      endpointOrTool,
      keyId = 'anonymous',
      team = 'unauthenticated',
      outcome,
      statusCode,
      durationMs = 0,
      meta = {},
    }) {
      const entry = {
        timestamp: new Date().toISOString(),
        request_id: requestId,
        interface: iface,
        endpoint_or_tool: endpointOrTool,
        key_id: keyId,
        team,
        outcome,
        status_code: statusCode,
        duration_ms: Math.max(0, Math.round(durationMs)),
        ...sanitizeMeta(meta),
      };

      emit(JSON.stringify(entry));

      const target = collection ?? (await getCollection(AUDIT_LOGS_COLLECTION));
      if (target) {
        try {
          await target.insertOne({ ...entry, timestamp_date: new Date(entry.timestamp) });
        } catch (err) {
          process.stderr.write(
            JSON.stringify({ level: 'error', msg: 'audit_db_write_failed', error: err.message }) + '\n'
          );
        }
      }
      return entry;
    },
  };
}

export const auditLogger = createAuditLogger();
