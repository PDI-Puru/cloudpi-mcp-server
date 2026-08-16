import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

export function registerGovernanceTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_policies',
    {
      title: 'List policies',
      description:
        'List governance and optimization policies. Cloud provider IDs: 1=AWS, 2=Azure, 3=GCP.',
      inputSchema: {
        cloudProviderId: z.number().int().min(1).max(3).optional().describe('1=AWS, 2=Azure, 3=GCP'),
        status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
        category: z.string().optional().describe('Policy category, e.g. cost-optimization'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ cloudProviderId, status, category }) => {
      const params: Record<string, string | number> = {};
      if (cloudProviderId !== undefined) params.cloudProviderId = cloudProviderId;
      if (status) params.status = status;
      if (category) params.category = category;
      return client.get('/v1/policy', params);
    }),
  );

  server.registerTool(
    'get_policy',
    {
      title: 'Get policy',
      description: 'Get a single policy including criteria, allowed actions, and linked workflows.',
      inputSchema: {
        policyId: z.string().describe('Policy ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ policyId }) => client.get(`/v1/policy/${policyId}`)),
  );

  server.registerTool(
    'list_workflows',
    {
      title: 'List workflows',
      description:
        'List automation workflows for a project, including execution stats and rule definitions.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        status: z.enum(['ACTIVE', 'INACTIVE', 'PAUSED']).optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, status }) => {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      return client.get(`/v1/workflow/all/${projectId}`, params);
    }),
  );

  server.registerTool(
    'get_workflow',
    {
      title: 'Get workflow',
      description: 'Get details of a single automation workflow by ID.',
      inputSchema: {
        workflowId: z.string().describe('Workflow ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workflowId }) => client.get(`/v1/workflow/${workflowId}`)),
  );

  server.registerTool(
    'update_workflow',
    {
      title: 'Update workflow',
      description:
        "Update a workflow's rules, conditions, actions, frequency, or status. Requires WRITE-level RBAC.",
      inputSchema: {
        workflowId: z.string().describe('Workflow ID to update'),
        updates: z
          .record(z.unknown())
          .describe('Fields to update: status, frequency, WorkflowRule conditions/actions'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    wrapTool(async ({ workflowId, updates }) =>
      client.post('/v1/workflow/update', { workflowId, ...updates }),
    ),
  );

  server.registerTool(
    'list_cost_allocation_rules',
    {
      title: 'List cost allocation rules',
      description:
        'Query cost assignment/allocation rules and the resources matching them. Rules allocate spend by account, region, and tags.',
      inputSchema: {
        orgIds: z.array(z.string()).describe('Organisation/account IDs to query'),
        ruleFilters: z.record(z.unknown()).optional().describe('Additional rule filter criteria'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ orgIds, ruleFilters }) =>
      client.post('/v1/org/rules/query', { org_ids: orgIds, ...ruleFilters }),
    ),
  );
}
