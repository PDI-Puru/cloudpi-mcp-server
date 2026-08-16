import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

export function registerOperationTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_tasks',
    {
      title: 'List tasks',
      description:
        'List CloudPi tasks generated from policies, recommendations, or users. Track ownership, status, and due dates.',
      inputSchema: {
        projectId: z.string().optional().describe('Project ID'),
        workspaceId: z.string().optional().describe('Workspace ID'),
        status: z.enum(['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED']).optional(),
        assignee: z.string().optional().describe('Assignee email or user ID'),
        limit: z.number().int().min(1).max(200).optional().describe('Max records to return'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, workspaceId, status, assignee, limit }) => {
      const params: Record<string, string | number> = {};
      if (projectId) params.projectId = projectId;
      if (workspaceId) params.workspaceId = workspaceId;
      if (status) params.status = status;
      if (assignee) params.assignee = assignee;
      if (limit !== undefined) params.limit = limit;
      return client.get('/v1/task', params);
    }),
  );

  server.registerTool(
    'get_task',
    {
      title: 'Get task',
      description: 'Get a single CloudPi task by ID.',
      inputSchema: {
        taskId: z.string().describe('Task ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ taskId }) => client.get(`/v1/task/${taskId}`)),
  );

  server.registerTool(
    'create_task',
    {
      title: 'Create task',
      description:
        'Create a CloudPi task (for example from tag-compliance gaps or a recommendation). Requires WRITE access.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        title: z.string().describe('Task title'),
        description: z.string().optional().describe('Task description'),
        assignee: z.string().optional().describe('Assignee email or user ID'),
        dueDate: z.string().optional().describe('ISO-8601 UTC due date'),
        sourceType: z
          .enum(['RECOMMENDATION', 'TAG_COMPLIANCE', 'POLICY', 'MANUAL'])
          .optional()
          .describe('Where the task originated'),
        sourceId: z.string().optional().describe('Related recommendation, policy, or resource ID'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    wrapTool(async (input) => client.post('/v1/task', input)),
  );

  server.registerTool(
    'list_tickets',
    {
      title: 'List tickets',
      description:
        'List tickets synced with Jira, ServiceNow, or Azure DevOps.',
      inputSchema: {
        projectId: z.string().optional().describe('Project ID'),
        workspaceId: z.string().optional().describe('Workspace ID'),
        provider: z.enum(['JIRA', 'SERVICENOW', 'AZURE_DEVOPS']).optional(),
        status: z.string().optional().describe('Provider-specific ticket status'),
        limit: z.number().int().min(1).max(200).optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, workspaceId, provider, status, limit }) => {
      const params: Record<string, string | number> = {};
      if (projectId) params.projectId = projectId;
      if (workspaceId) params.workspaceId = workspaceId;
      if (provider) params.provider = provider;
      if (status) params.status = status;
      if (limit !== undefined) params.limit = limit;
      return client.get('/v1/ticket', params);
    }),
  );

  server.registerTool(
    'search_audit_logs',
    {
      title: 'Search audit logs',
      description:
        'Search CloudPi audit logs via the documented /api/v1/audit-logs API. Use a query string and optional time range.',
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe('Search query, e.g. event_type:resource.delete or category:cost'),
        startTime: z.string().optional().describe('ISO-8601 UTC start time'),
        endTime: z.string().optional().describe('ISO-8601 UTC end time'),
        user: z.string().optional().describe('Filter by user email'),
        resourceType: z.string().optional().describe('Filter by resource type'),
        limit: z.number().int().min(1).max(500).optional().describe('Max records (GET listing)'),
        offset: z.number().int().min(0).optional().describe('Listing offset'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ query, startTime, endTime, user, resourceType, limit, offset }) => {
      if (query || startTime || endTime || user || resourceType) {
        return client.post('/api/v1/audit-logs/search', {
          query,
          start_time: startTime,
          end_time: endTime,
          filters: {
            ...(user ? { user } : {}),
            ...(resourceType ? { resource_type: resourceType } : {}),
          },
        });
      }
      return client.get('/api/v1/audit-logs', {
        limit: limit ?? 100,
        offset: offset ?? 0,
      });
    }),
  );
}
