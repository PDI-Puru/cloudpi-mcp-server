import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { api } from '../client.js';

export function registerProjectTools(server: McpServer): void {

  server.tool(
    'list_workspaces',
    'List all CloudPi workspaces the authenticated user has access to.',
    {},
    async () => {
      const { data } = await api.get('/v1/workspace');
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'get_workspace',
    'Get a workspace by its refTx identifier.',
    { refTx: z.string().describe('Workspace refTx identifier') },
    async ({ refTx }) => {
      const { data } = await api.get(`/v1/workspace/${refTx}`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_projects',
    'List cloud projects/accounts registered in CloudPi, optionally filtered by workspace.',
    {
      workspaceId: z.string().optional().describe('Filter by workspace ID'),
      status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING']).optional(),
    },
    async ({ workspaceId, status }) => {
      const params: Record<string, string> = {};
      if (workspaceId) params.workspaceId = workspaceId;
      if (status) params.status = status;
      const { data } = await api.get('/v1/project', { params });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'get_project',
    'Get details of a single cloud project/account by ID.',
    { projectId: z.string().describe('Project ID') },
    async ({ projectId }) => {
      const { data } = await api.get(`/v1/project/${projectId}`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'get_project_health',
    'Get health and highlights for a project: data freshness, collector errors, last sync time.',
    { projectId: z.string().describe('Project ID') },
    async ({ projectId }) => {
      const { data } = await api.get(`/v1/project/${projectId}/health`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_project_groups',
    'List project groups for a workspace.',
    { workspaceId: z.string().describe('Workspace ID') },
    async ({ workspaceId }) => {
      const { data } = await api.get('/v1/project-group', { params: { workspaceId } });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

}
