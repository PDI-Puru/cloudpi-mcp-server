import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { api } from '../client.js';

export function registerGovernanceTools(server: McpServer): void {

  server.tool(
    'list_policies',
    'List governance policies, optionally filtered by cloud provider or status.',
    {
      cloudProviderId: z.number().optional().describe('Cloud provider ID: 1=AWS, 2=Azure, 3=GCP'),
      status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
    },
    async ({ cloudProviderId, status }) => {
      const params: Record<string, string | number> = {};
      if (cloudProviderId !== undefined) params.cloudProviderId = cloudProviderId;
      if (status) params.status = status;
      const { data } = await api.get('/v1/policy', { params });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_workflows',
    'List all automation workflows for a project, including execution stats and rule definitions.',
    {
      projectId: z.string().describe('Project ID'),
      status: z.enum(['ACTIVE', 'INACTIVE', 'PAUSED']).optional(),
    },
    async ({ projectId, status }) => {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      const { data } = await api.get(`/v1/workflow/all/${projectId}`, { params });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'get_workflow',
    'Get details of a single automation workflow by ID.',
    { workflowId: z.string().describe('Workflow ID') },
    async ({ workflowId }) => {
      const { data } = await api.get(`/v1/workflow/${workflowId}`);
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'update_workflow',
    "Update a workflow's rules, conditions, actions, or schedule.",
    {
      workflowId: z.string().describe('Workflow ID to update'),
      updates: z.record(z.unknown()).describe('Fields to update: status, frequency, WorkflowRule conditions/actions'),
    },
    async ({ workflowId, updates }) => {
      const { data } = await api.post('/v1/workflow/update', { workflowId, ...updates });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_cost_allocation_rules',
    'Query cost allocation rules and the resources matching them.',
    {
      orgIds: z.array(z.string()).describe('Organisation/account IDs to query'),
      ruleFilters: z.record(z.unknown()).optional().describe('Additional rule filter criteria'),
    },
    async ({ orgIds, ruleFilters }) => {
      const { data } = await api.post('/v1/org/rules/query', { org_ids: orgIds, ...ruleFilters });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

}
