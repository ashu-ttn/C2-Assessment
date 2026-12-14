import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { authService } from '../services/authService.js';
import { auditLogger } from '../services/auditService.js';
import { createKnowledgeMcpServer } from './server.js';

process.env.MCP_TRANSPORT = 'stdio';

async function main() {
  const rawKey = process.env.MCP_API_KEY;
  const authResult = await authService.authenticate(rawKey);

  if (!authResult.authenticated) {
    await auditLogger.log({
      iface: 'mcp_stdio',
      endpointOrTool: 'stdio_connect',
      keyId: authResult.keyId || 'anonymous',
      team: authResult.team || 'unauthenticated',
      outcome: 'unauthorized',
      statusCode: 401,
      meta: { reason: authResult.reason },
    });
    process.stderr.write('Unauthorized: valid MCP_API_KEY is required.\n');
    process.exit(1);
  }

  const server = createKnowledgeMcpServer({
    authContext: {
      keyId: authResult.keyId,
      team: authResult.team,
      allowedTeams: authResult.allowedTeams,
    },
    iface: 'mcp_stdio',
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`MCP stdio fatal error: ${err.message}\n`);
  process.exit(1);
});
