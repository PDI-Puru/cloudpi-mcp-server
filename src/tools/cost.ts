import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { api } from '../client.js';

export function registerCostTools(server: McpServer): void {

  server.tool(
    'list_billing_views',
    'List CloudPi billing views (cost groupings). Filter by workspaceId, projectId, or status.',
    {
      workspaceId: z.string().optional().describe('Workspace ID to filter by'),
      projectId: z.string().optional().describe('Project ID to filter by'),
      status: z.enum(['ACTIVE', 'INACTIVE']).optional().describe('View status filter'),
    },
    async ({ workspaceId, projectId, status }) => {
      const params: Record<string, string> = {};
      if (workspaceId) params.workspace_id = workspaceId;
      if (projectId) params.project_id = projectId;
      if (status) params.status = status;
      const { data } = await api.get('/v1/billing-view', { params });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'get_billing_view',
    'Get a single billing view by ID.',
    { id: z.string().describe('Billing view ID') },
    async ({ id }) => {
      const { data } = await api.get(`/v1/billing-view/${id}`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_billing_views_by_workspace',
    'List all billing views for a specific workspace.',
    { workspaceId: z.string().describe('Workspace ID') },
    async ({ workspaceId }) => {
      const { data } = await api.get(`/v1/billing-view/workspace/${workspaceId}`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'get_budget',
    'Get budget details for a project, including spending vs target and forecasts.',
    { projectId: z.string().describe('Project ID') },
    async ({ projectId }) => {
      const { data } = await api.get(`/v1/budget/get/${projectId}`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'get_savings_filter_options',
    'Get distinct filter values for the True Savings dashboard (scope types, source types, statuses, services, regions, cloud providers, savings modes).',
    { projectId: z.string().describe('Project ID') },
    async ({ projectId }) => {
      const { data } = await api.get(`/v1/true-savings/filter-options/${projectId}`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'run_cost_query',
    'Execute a CloudPi query-builder query to analyse cost data. Provide a JSON query definition with filters, grouping, and aggregations.',
    {
      projectId: z.string().describe('Project ID context for the query'),
      query: z.record(z.unknown()).describe('Query definition object (filters, groupBy, aggregations, timeRange)'),
    },
    async ({ projectId, query }) => {
      const { data } = await api.post('/v1/query-builder/execute', { projectId, query });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

}
