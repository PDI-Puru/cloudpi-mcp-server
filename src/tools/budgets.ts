import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

export function registerBudgetTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_budgets',
    {
      title: 'List budgets',
      description:
        'List cloud spending budgets. Optionally filter by project, workspace, or project group. Returns allocated vs used vs forecast.',
      inputSchema: {
        projectId: z.string().optional().describe('Project ID'),
        workspaceId: z.string().optional().describe('Workspace ID'),
        projectGroupId: z.string().optional().describe('Project group ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, workspaceId, projectGroupId }) => {
      const params: Record<string, string> = {};
      if (projectId) params.projectId = projectId;
      if (workspaceId) params.workspaceId = workspaceId;
      if (projectGroupId) params.projectGroupId = projectGroupId;
      return client.get('/v1/budget', params);
    }),
  );

  server.registerTool(
    'get_budget',
    {
      title: 'Get budget',
      description:
        'Get budget details for a project, including spending vs target, thresholds, alerts, and forecasts.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId }) => client.get(`/v1/budget/get/${projectId}`)),
  );

  server.registerTool(
    'create_budget',
    {
      title: 'Create budget',
      description:
        'Create a spending budget for a project. Period is ANNUAL or QUARTERLY. Requires WRITE access.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        name: z.string().describe('Budget name, e.g. Project_Alpha_Budget'),
        period: z.enum(['ANNUAL', 'QUARTERLY']).describe('Budget cycle'),
        startDate: z.string().describe('Period start as YYYY-MM or ISO-8601 date'),
        allocatedBudget: z.number().positive().describe('Total allocated amount in workspace currency'),
        thresholdPercent: z.number().min(1).max(100).optional().describe('Alert threshold percentage'),
        escalationType: z.enum(['PERCENT', 'AMOUNT']).optional().describe('Forecast auto-approval style'),
        escalationValue: z.number().optional().describe('Auto-approval threshold (percent or amount)'),
        alertEmails: z.array(z.string().email()).optional().describe('Alert notification emails'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    wrapTool(async (input) =>
      client.post('/v1/budget', {
        projectId: input.projectId,
        name: input.name,
        period: input.period,
        startDate: input.startDate,
        allocatedBudget: input.allocatedBudget,
        thresholdPercent: input.thresholdPercent,
        escalationType: input.escalationType,
        escalationValue: input.escalationValue,
        alertEmails: input.alertEmails,
      }),
    ),
  );

  server.registerTool(
    'lock_budget',
    {
      title: 'Lock or unlock budget',
      description:
        'Lock a budget to prevent edits, or unlock it for authorized users. Requires WRITE access.',
      inputSchema: {
        budgetId: z.string().describe('Budget ID'),
        locked: z.boolean().describe('true to lock, false to unlock'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    wrapTool(async ({ budgetId, locked }) => client.post('/v1/budget/lock', { budgetId, locked })),
  );
}
