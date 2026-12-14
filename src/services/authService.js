import { createHash, timingSafeEqual } from 'node:crypto';
import { getCollection } from '../providers/db.js';
import { API_KEYS_COLLECTION, CALLER_TEAMS, getAllowedTeams } from '../config/index.js';

/**
 * Compute deterministic SHA-256 hex digest for an API key.
 */
export function hashApiKey(rawKey) {
  if (typeof rawKey !== 'string' || !rawKey.trim()) {
    return null;
  }
  return createHash('sha256').update(rawKey.trim(), 'utf8').digest('hex');
}

/**
 * Constant-time hex string comparison to avoid timing side-channels.
 */
function safeHashMatch(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

/**
 * Extract raw API key from Express/HTTP headers (`x-api-key` or `authorization: Bearer ...`).
 */
export function extractApiKey(headers = {}) {
  const normalized = {};
  for (const [k, v] of Object.entries(headers)) {
    normalized[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
  }

  const xApiKey = normalized['x-api-key'];
  if (typeof xApiKey === 'string' && xApiKey.trim()) {
    return xApiKey.trim();
  }

  const auth = normalized['authorization'];
  if (typeof auth === 'string') {
    const match = auth.match(/^Bearer\s+(.+)$/i);
    if (match && match[1].trim()) {
      return match[1].trim();
    }
  }
  return null;
}

/**
 * Create an auth service backed by MongoDB `api_keys` (or an injected collection for tests).
 */
export function createAuthService({ collection = null } = {}) {
  const getCol = async () => collection ?? getCollection(API_KEYS_COLLECTION);

  return {
    async authenticate(rawKey) {
      const keyHash = hashApiKey(rawKey);
      if (!keyHash) {
        return { authenticated: false, reason: 'missing_key' };
      }

      const col = await getCol();
      const record = await col.findOne({ key_hash: keyHash });
      if (!record || !safeHashMatch(record.key_hash, keyHash)) {
        return { authenticated: false, reason: 'invalid_key' };
      }

      if (record.status !== 'active') {
        return {
          authenticated: false,
          reason: 'revoked_key',
          keyId: record.key_id,
          team: record.team,
        };
      }

      if (!CALLER_TEAMS.has(record.team)) {
        return { authenticated: false, reason: 'invalid_team' };
      }

      return {
        authenticated: true,
        keyId: record.key_id,
        team: record.team,
        allowedTeams: getAllowedTeams(record.team),
      };
    },

    async upsertKey({ keyId, rawKey, team, status = 'active' }) {
      if (!CALLER_TEAMS.has(team)) {
        throw new Error(`Invalid team "${team}". Must be one of: hr, finance, general`);
      }
      const keyHash = hashApiKey(rawKey);
      if (!keyHash) throw new Error('API key must be a non-empty string');

      const now = new Date();
      const col = await getCol();
      await col.updateOne(
        { key_id: keyId },
        {
          $set: {
            key_id: keyId,
            key_hash: keyHash,
            team,
            status,
            updated_at: now,
            revoked_at: status === 'revoked' ? now : null,
          },
          $setOnInsert: { created_at: now },
        },
        { upsert: true }
      );
      return { keyId, team, status };
    },

    async revokeKey(keyId) {
      const now = new Date();
      const col = await getCol();
      const res = await col.updateOne(
        { key_id: keyId },
        { $set: { status: 'revoked', revoked_at: now, updated_at: now } }
      );
      return res.matchedCount > 0;
    },

    async listKeys() {
      const col = await getCol();
      return col
        .find({}, { projection: { _id: 0, key_hash: 0 } })
        .sort({ key_id: 1 })
        .toArray();
    },
  };
}

export const authService = createAuthService();
