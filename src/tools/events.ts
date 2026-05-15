import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { api } from '../client.js';

export function registerEventTools(server: McpServer): void {

  server.tool(
    'list_queued_jobs',
    'List queued automation jobs for an executor. PiP=PiFlask, BE=backend. Use to check pending/running/failed jobs.',
    {
      executor: z.enum(['PiP', 'BE']).describe('Executor type'),
      status: z.enum(['INIT', 'INPR', 'SUCC', 'FAIL']).optional().describe('Filter by job status'),
    },
    async ({ executor, status }) => {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      const { data } = await api.get(`/v1/event/getQueuedJobs/${executor}`, { params });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'trigger_event',
    'Manually trigger a scheduled event (e.g. SCHEDULE_PROCESSING, RECOM_GENERATOR, BILLING_INGESTION).',
    {
      name: z.string().describe('Event name, e.g. SCHEDULE_PROCESSING'),
      frequency: z.string().optional().describe('Cron expression or frequency string'),
      inputJson: z.record(z.unknown()).optional().describe('Optional input payload for the event'),
    },
    async ({ name, frequency, inputJson }) => {
      const { data } = await api.post('/v1/event/trigger', { name, frequency, inputJson });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_schedules',
    'List configured schedules for a project.',
    {
      projectId: z.string().describe('Project ID'),
      status: z.enum(['ACTIVE', 'INACTIVE', 'PAUSED']).optional(),
    },
    async ({ projectId, status }) => {
      const params: Record<string, string> = { projectId };
      if (status) params.status = status;
      const { data } = await api.get('/v1/schedule', { params });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_scheduler_dashboard',
    'Get scheduler execution dashboard: recent runs, success/failure counts, next scheduled times.',
    { projectId: z.string().describe('Project ID') },
    async ({ projectId }) => {
      const { data } = await api.get('/v1/scheduler-dashboard', { params: { projectId } });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'list_activity_log',
    'Get the audit activity log for a workspace or project.',
    {
      workspaceId: z.string().optional().describe('Workspace ID'),
      projectId: z.string().optional().describe('Project ID'),
      limit: z.number().int().min(1).max(200).default(50).describe('Max records to return'),
    },
    async ({ workspaceId, projectId, limit }) => {
      const params: Record<string, string | number> = { limit };
      if (workspaceId) params.workspaceId = workspaceId;
      if (projectId) params.projectId = projectId;
      const { data } = await api.get('/v1/activity-log', { params });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

}
