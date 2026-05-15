#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { registerCostTools } from './tools/cost.js';
import { registerGovernanceTools } from './tools/governance.js';
import { registerTagTools } from './tools/tags.js';
import { registerProjectTools } from './tools/projects.js';
import { registerEventTools } from './tools/events.js';

const server = new McpServer(
  { name: 'cloudpi-mcp', version: '1.0.0' },
  {
    instructions: [
      'CloudPi FinOps platform MCP server.',
      'Call list_workspaces or list_projects first to discover available IDs.',
      'Write operations (trigger_event, update_workflow) require WRITE-level RBAC on the relevant menu.',
      'Dates are ISO-8601 UTC. Cost amounts use the workspace currency — check get_workspace for the code.',
    ].join(' '),
  },
);

registerCostTools(server);
registerGovernanceTools(server);
registerTagTools(server);
registerProjectTools(server);
registerEventTools(server);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('CloudPi MCP server running on stdio');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
