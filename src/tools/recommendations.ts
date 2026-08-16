import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

const recommendationStatus = z.enum([
  'INITIATED',
  'IN_PROGRESS',
  'COMPLETED',
  'IGNORED',
  'SNOOZED',
  'NOT_REMEDIATED',
]);

export function registerRecommendationTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_recommendations',
    {
      title: 'List recommendations',
      description:
        'List CloudPi optimization and governance recommendations. Filter by project, category, status, priority, service, or region.',
      inputSchema: {
        projectId: z.string().optional().describe('Project ID'),
        workspaceId: z.string().optional().describe('Workspace ID'),
        category: z
          .enum(['OPTIMIZATION', 'GOVERNANCE', 'PERFORMANCE', 'SECURITY'])
          .optional()
          .describe('Recommendation category'),
        status: recommendationStatus.optional(),
        priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
        service: z.string().optional().describe('Cloud service name'),
        region: z.string().optional().describe('Cloud region'),
        policyName: z.string().optional().describe('Policy name filter'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async (args) => {
      const params: Record<string, string> = {};
      for (const [key, value] of Object.entries(args)) {
        if (value !== undefined) params[key] = String(value);
      }
      return client.get('/v1/recommendation', params);
    }),
  );

  server.registerTool(
    'get_recommendation',
    {
      title: 'Get recommendation',
      description:
        'Get a single recommendation: resource details, estimated annual savings, utilization, workflow status, and logs.',
      inputSchema: {
        recommendationId: z.string().describe('Recommendation ID (RecId)'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ recommendationId }) => client.get(`/v1/recommendation/${recommendationId}`)),
  );

  server.registerTool(
    'get_recommendation_summary',
    {
      title: 'Get recommendation summary',
      description:
        'Get recommendation KPI cards: total count, potential savings, realized savings, not remediated, and in progress.',
      inputSchema: {
        projectId: z.string().optional().describe('Project ID'),
        workspaceId: z.string().optional().describe('Workspace ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, workspaceId }) => {
      const params: Record<string, string> = {};
      if (projectId) params.projectId = projectId;
      if (workspaceId) params.workspaceId = workspaceId;
      return client.get('/v1/recommendation/summary', params);
    }),
  );

  server.registerTool(
    'update_recommendation_status',
    {
      title: 'Update recommendation status',
      description:
        'Ignore or snooze a recommendation (or restore it). Requires WRITE access. Use workflows for actual remediation.',
      inputSchema: {
        recommendationId: z.string().describe('Recommendation ID'),
        status: z.enum(['IGNORED', 'SNOOZED', 'INITIATED']).describe('New status'),
        snoozeUntil: z.string().optional().describe('ISO-8601 UTC date when snooze expires'),
        reason: z.string().optional().describe('Optional reason for the status change'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    wrapTool(async ({ recommendationId, status, snoozeUntil, reason }) =>
      client.post('/v1/recommendation/status', { recommendationId, status, snoozeUntil, reason }),
    ),
  );
}
