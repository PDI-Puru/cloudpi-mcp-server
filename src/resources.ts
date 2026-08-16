import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CloudPiClient } from './client.js';
import type { CloudPiConfig } from './config.js';

export function registerResources(
  server: McpServer,
  client: CloudPiClient,
  config: CloudPiConfig,
): void {
  server.resource(
    'server_status',
    'cloudpi://status',
    {
      description: 'CloudPi MCP server configuration (no secrets) and connectivity hints.',
      mimeType: 'application/json',
    },
    async () => ({
      contents: [
        {
          uri: 'cloudpi://status',
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              name: 'cloudpi-mcp',
              version: '1.0.0',
              baseUrl: config.baseUrl,
              apiPrefix: config.apiPrefix || '(none)',
              authConfigured: Boolean(config.token),
              timeoutMs: config.timeoutMs,
              transport: config.transport,
              docs: 'https://doc.cloudpi.ai/',
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.resource(
    'usage_guide',
    'cloudpi://guide',
    {
      description: 'How an assistant should use CloudPi tools.',
      mimeType: 'text/markdown',
    },
    async () => ({
      contents: [
        {
          uri: 'cloudpi://guide',
          mimeType: 'text/markdown',
          text: [
            '# CloudPi MCP usage',
            '',
            '1. Call `list_workspaces` then `list_projects` to discover IDs.',
            '2. Use `get_workspace` for the currency code before discussing amounts.',
            '3. Cost analysis: `list_billing_views` → `run_cost_query` / `get_forecast` / `list_cost_anomalies`.',
            '4. Budgets: `list_budgets` or `get_budget`. Writes need RBAC WRITE.',
            '5. Savings: `get_recommendation_summary` → `list_recommendations` → `get_true_savings`.',
            '6. Governance: `list_policies` / `list_workflows` / `query_tag_compliance`.',
            '7. Dates are ISO-8601 UTC. Cost types: BILLED, EFFECTIVE, LIST.',
          ].join('\n'),
        },
      ],
    }),
  );

  server.resource(
    'workspaces',
    'cloudpi://workspaces',
    {
      description: 'Live list of workspaces visible to the configured token.',
      mimeType: 'application/json',
    },
    async () => {
      const data = await client.get('/v1/workspace');
      return {
        contents: [
          {
            uri: 'cloudpi://workspaces',
            mimeType: 'application/json',
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    },
  );
}
