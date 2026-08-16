import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createClient, type CloudPiClient } from './client.js';
import { loadConfig, type CloudPiConfig } from './config.js';
import { registerPrompts } from './prompts.js';
import { registerResources } from './resources.js';
import { registerBudgetTools } from './tools/budgets.js';
import { registerCostTools } from './tools/cost.js';
import { registerEventTools } from './tools/events.js';
import { registerGovernanceTools } from './tools/governance.js';
import { registerOperationTools } from './tools/operations.js';
import { registerProjectTools } from './tools/projects.js';
import { registerRecommendationTools } from './tools/recommendations.js';
import { registerTagTools } from './tools/tags.js';

export const SERVER_NAME = 'cloudpi-mcp';
export const SERVER_VERSION = '1.0.0';

export interface CreateServerOptions {
  config?: CloudPiConfig;
  client?: CloudPiClient;
}

export function createCloudPiServer(options: CreateServerOptions = {}): McpServer {
  const config = options.config ?? loadConfig();
  const client = options.client ?? createClient(config);

  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    {
      instructions: [
        'CloudPi FinOps platform MCP server.',
        'Call list_workspaces or list_projects first to discover available IDs.',
        'Write operations (create_budget, lock_budget, create_task, create_tag_strategy_key, trigger_event, update_workflow, update_recommendation_status) require WRITE-level RBAC.',
        'Dates are ISO-8601 UTC. Cost amounts use the workspace currency — check get_workspace for the code.',
        'Cost types: BILLED (invoice), EFFECTIVE (after commitments), LIST (on-demand).',
      ].join(' '),
    },
  );

  registerProjectTools(server, client);
  registerCostTools(server, client);
  registerBudgetTools(server, client);
  registerRecommendationTools(server, client);
  registerGovernanceTools(server, client);
  registerTagTools(server, client);
  registerEventTools(server, client);
  registerOperationTools(server, client);
  registerResources(server, client, config);
  registerPrompts(server);

  return server;
}
