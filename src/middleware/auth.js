import { randomUUID } from 'node:crypto';
import { authService, extractApiKey } from '../services/authService.js';
import { auditLogger } from '../services/auditService.js';

/**
 * Express middleware enforcing API key authentication and server-side team resolution.
 * Never reveals whether a key was missing, unknown, or revoked in the HTTP response.
 */
export function createAuthMiddleware({ auth = authService, audit = auditLogger, iface = 'rest' } = {}) {
  return async function requireApiKey(req, res, next) {
    const requestId = randomUUID();
    const start = performance.now();
    req.requestId = requestId;
    req.startTime = start;

    const rawKey = extractApiKey(req.headers);
    const result = await auth.authenticate(rawKey);

    if (!result.authenticated) {
      await audit.log({
        requestId,
        iface,
        endpointOrTool: `${req.method} ${req.path}`,
        keyId: result.keyId || 'anonymous',
        team: result.team || 'unauthenticated',
        outcome: 'unauthorized',
        statusCode: 401,
        durationMs: performance.now() - start,
        meta: { reason: result.reason },
      });
      return res.status(401).json({ error: 'Unauthorized' });
    }

    req.auth = {
      keyId: result.keyId,
      team: result.team,
      allowedTeams: result.allowedTeams,
    };
    return next();
  };
}

export const requireApiKey = createAuthMiddleware();

