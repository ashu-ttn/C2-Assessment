import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createKnowledgeMcpServer } from './server.js';

/**
 * Express route handler for Streamable HTTP MCP requests (`/mcp`).
 * Expects `req.auth` to be populated by `requireApiKey` middleware.
 */
export async function handleMcpHttp(req, res) {
  const server = createKnowledgeMcpServer({
    authContext: req.auth,
    iface: 'mcp_http',
  });

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on('close', () => {
    transport.close().catch(() => {});
    server.close().catch(() => {});
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}

