import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

export function registerProjectTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_workspaces',
    {
      title: 'List workspaces',
      description:
        'List CloudPi workspaces the authenticated user can access. Call this first to discover workspace IDs.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async () => client.get('/v1/workspace')),
  );

  server.registerTool(
    'get_workspace',
    {
      title: 'Get workspace',
      description:
        'Get a workspace by its refTx identifier, including currency code used for cost amounts.',
      inputSchema: {
        refTx: z.string().describe('Workspace refTx identifier'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ refTx }) => client.get(`/v1/workspace/${refTx}`)),
  );

  server.registerTool(
    'list_projects',
    {
      title: 'List projects',
      description:
        'List cloud projects/accounts registered in CloudPi. Projects are the primary unit for cost, inventory, and recommendations.',
      inputSchema: {
        workspaceId: z.string().optional().describe('Filter by workspace ID'),
        status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING']).optional().describe('Project status filter'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId, status }) => {
      const params: Record<string, string> = {};
      if (workspaceId) params.workspaceId = workspaceId;
      if (status) params.status = status;
      return client.get('/v1/project', params);
    }),
  );

  server.registerTool(
    'get_project',
    {
      title: 'Get project',
      description: 'Get details of a single cloud project/account by ID.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId }) => client.get(`/v1/project/${projectId}`)),
  );

  server.registerTool(
    'get_project_health',
    {
      title: 'Get project health',
      description:
        'Get health and highlights for a project: data freshness, collector errors, and last sync time.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId }) => client.get(`/v1/project/${projectId}/health`)),
  );

  server.registerTool(
    'list_project_groups',
    {
      title: 'List project groups',
      description: 'List project groups for a workspace. Groups roll up reporting across multiple projects.',
      inputSchema: {
        workspaceId: z.string().describe('Workspace ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId }) => client.get('/v1/project-group', { workspaceId })),
  );
}
