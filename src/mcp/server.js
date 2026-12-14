import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { knowledgeService } from '../services/knowledgeService.js';
import { auditLogger } from '../services/auditService.js';
import { NOT_FOUND, SECTION_NOT_FOUND } from '../config/index.js';

/**
 * Create an MCP server instance bound to a trusted, pre-authenticated `authContext`.
 * Every tool enforces `authContext.allowedTeams` independently and logs via `auditLogger`.
 */
export function createKnowledgeMcpServer({
  authContext,
  knowledge = knowledgeService,
  audit = auditLogger,
  iface = 'mcp_http',
} = {}) {
  if (!authContext || !Array.isArray(authContext.allowedTeams) || !authContext.keyId) {
    throw new Error('Authenticated context is required to initialize MCP server');
  }

  const server = new McpServer({
    name: 'secure-knowledge-assistant',
    version: '1.0.0',
  });

  server.registerTool(
    'search_knowledge',
    {
      title: 'Search Internal Knowledge Base',
      description:
        'Search internal company documents authorized for the authenticated user. Returns matching excerpts with document and section citations.',
      inputSchema: {
        query: z.string().min(1).max(1000).describe('The search query'),
        limit: z.number().int().min(1).max(10).optional().default(5),
      },
    },
    async ({ query, limit = 5 }) => {
      console.error('[MCP DEBUG]', JSON.stringify({
        query,
        limit,
        authContext,
      }, null, 2));
      const start = performance.now();
      const requestId = randomUUID();
      try {
        const results = await knowledge.searchKnowledge({
          query,
          allowedTeams: authContext.allowedTeams,
          limit,
        });

        await audit.log({
          requestId,
          iface,
          endpointOrTool: 'search_knowledge',
          keyId: authContext.keyId,
          team: authContext.team,
          outcome: results.length ? 'success' : 'not_found',
          statusCode: 200,
          durationMs: performance.now() - start,
          meta: { result_count: results.length },
        });

        const payload = results.length
          ? { results }
          : { results: [], message: NOT_FOUND };

        return {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        };
      } catch (err) {
        await audit.log({
          requestId,
          iface,
          endpointOrTool: 'search_knowledge',
          keyId: authContext.keyId,
          team: authContext.team,
          outcome: 'error',
          statusCode: 500,
          durationMs: performance.now() - start,
        });
        return {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: 'Internal search error' }) }],
        };
      }
    }
  );

  server.registerTool(
    'get_document_section',
    {
      title: 'Get Document Section',
      description:
        'Retrieve a specific document section by doc_id and section slug/name, subject to authorization.',
      inputSchema: {
        doc_id: z.string().min(1).max(200).describe('Document identifier (e.g. all-it-security-handbook)'),
        section: z.string().min(1).max(200).describe('Section name or slug (e.g. devices)'),
      },
    },
    async ({ doc_id, section }) => {
      const start = performance.now();
      const requestId = randomUUID();
      try {
        const result = await knowledge.getDocumentSection({
          docId: doc_id,
          section,
          allowedTeams: authContext.allowedTeams,
        });

        await audit.log({
          requestId,
          iface,
          endpointOrTool: 'get_document_section',
          keyId: authContext.keyId,
          team: authContext.team,
          outcome: result.found ? 'success' : 'not_found',
          statusCode: result.found ? 200 : 404,
          durationMs: performance.now() - start,
        });

        const payload = result.found
          ? result
          : { found: false, message: SECTION_NOT_FOUND };

        return {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        };
      } catch (err) {
        await audit.log({
          requestId,
          iface,
          endpointOrTool: 'get_document_section',
          keyId: authContext.keyId,
          team: authContext.team,
          outcome: 'error',
          statusCode: 500,
          durationMs: performance.now() - start,
        });
        return {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: 'Internal lookup error' }) }],
        };
      }
    }
  );

  server.registerTool(
    'list_sources',
    {
      title: 'List Authorized Sources',
      description:
        'List all latest-version internal documents that the authenticated user is authorized to access.',
      inputSchema: {},
    },
    async () => {
      const start = performance.now();
      const requestId = randomUUID();
      try {
        const sources = await knowledge.listSources({
          allowedTeams: authContext.allowedTeams,
        });

        await audit.log({
          requestId,
          iface,
          endpointOrTool: 'list_sources',
          keyId: authContext.keyId,
          team: authContext.team,
          outcome: 'success',
          statusCode: 200,
          durationMs: performance.now() - start,
          meta: { source_count: sources.length },
        });

        return {
          content: [{ type: 'text', text: JSON.stringify({ sources }, null, 2) }],
        };
      } catch (err) {
        await audit.log({
          requestId,
          iface,
          endpointOrTool: 'list_sources',
          keyId: authContext.keyId,
          team: authContext.team,
          outcome: 'error',
          statusCode: 500,
          durationMs: performance.now() - start,
        });
        return {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: 'Internal list error' }) }],
        };
      }
    }
  );

  return server;
}

