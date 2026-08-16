import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

const costType = z.enum(['BILLED', 'EFFECTIVE', 'LIST']).describe(
  'Cost perspective: BILLED (invoiced), EFFECTIVE (after discounts/commitments), LIST (on-demand)',
);

export function registerCostTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_billing_views',
    {
      title: 'List billing views',
      description:
        'List CloudPi billing views (saved cost groupings/filters). Filter by workspace, project, or status.',
      inputSchema: {
        workspaceId: z.string().optional().describe('Workspace ID to filter by'),
        projectId: z.string().optional().describe('Project ID to filter by'),
        status: z.enum(['ACTIVE', 'INACTIVE']).optional().describe('View status filter'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId, projectId, status }) => {
      const params: Record<string, string> = {};
      if (workspaceId) params.workspace_id = workspaceId;
      if (projectId) params.project_id = projectId;
      if (status) params.status = status;
      return client.get('/v1/billing-view', params);
    }),
  );

  server.registerTool(
    'get_billing_view',
    {
      title: 'Get billing view',
      description: 'Get a single billing view by ID, including filters, grouping, and metrics.',
      inputSchema: {
        id: z.string().describe('Billing view ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ id }) => client.get(`/v1/billing-view/${id}`)),
  );

  server.registerTool(
    'list_billing_views_by_workspace',
    {
      title: 'List billing views by workspace',
      description: 'List all billing views for a specific workspace.',
      inputSchema: {
        workspaceId: z.string().describe('Workspace ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId }) => client.get(`/v1/billing-view/workspace/${workspaceId}`)),
  );

  server.registerTool(
    'run_cost_query',
    {
      title: 'Run cost query',
      description:
        'Execute a CloudPi query-builder query to analyse cost data. Provide filters, grouping, aggregations, and a time range.',
      inputSchema: {
        projectId: z.string().describe('Project ID context for the query'),
        query: z
          .record(z.unknown())
          .describe('Query definition object (filters, groupBy, aggregations, timeRange)'),
        costType: costType.optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, query, costType: type }) =>
      client.post('/v1/query-builder/execute', { projectId, query, costType: type }),
    ),
  );

  server.registerTool(
    'get_forecast',
    {
      title: 'Get cost forecast',
      description:
        'Get CloudPi forecast and projection costs for a project. Projections are algorithm-based; forecasts may include user-provided monthly values.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        months: z.number().int().min(1).max(24).optional().describe('Number of months to forecast'),
        costType: costType.optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, months, costType: type }) => {
      const params: Record<string, string | number> = {};
      if (months !== undefined) params.months = months;
      if (type) params.costType = type;
      return client.get(`/v1/forecast/get/${projectId}`, params);
    }),
  );

  server.registerTool(
    'list_cost_anomalies',
    {
      title: 'List cost anomalies',
      description:
        'List detected cost anomalies for a project or workspace (spend spikes, unusual service growth).',
      inputSchema: {
        projectId: z.string().optional().describe('Project ID'),
        workspaceId: z.string().optional().describe('Workspace ID'),
        startDate: z.string().optional().describe('ISO-8601 UTC start date'),
        endDate: z.string().optional().describe('ISO-8601 UTC end date'),
        severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, workspaceId, startDate, endDate, severity }) => {
      const params: Record<string, string> = {};
      if (projectId) params.projectId = projectId;
      if (workspaceId) params.workspaceId = workspaceId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (severity) params.severity = severity;
      return client.get('/v1/anomaly', params);
    }),
  );

  server.registerTool(
    'get_savings_filter_options',
    {
      title: 'Get True Savings filter options',
      description:
        'Get distinct filter values for the True Savings dashboard (scope types, source types, statuses, services, regions, cloud providers, savings modes).',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId }) => client.get(`/v1/true-savings/filter-options/${projectId}`)),
  );

  server.registerTool(
    'get_true_savings',
    {
      title: 'Get True Savings',
      description:
        'Get True Savings dashboard data for a project: potential, realized, and remaining optimization savings.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        startDate: z.string().optional().describe('ISO-8601 UTC start date'),
        endDate: z.string().optional().describe('ISO-8601 UTC end date'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, startDate, endDate }) => {
      const params: Record<string, string> = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      return client.get(`/v1/true-savings/${projectId}`, params);
    }),
  );

  server.registerTool(
    'query_true_savings',
    {
      title: 'Query True Savings',
      description: 'Query True Savings records with filters (service, region, status, savings mode).',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        filters: z.record(z.unknown()).optional().describe('Filter criteria matching get_savings_filter_options'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, filters }) =>
      client.post('/v1/true-savings/query', { projectId, ...filters }),
    ),
  );
}
