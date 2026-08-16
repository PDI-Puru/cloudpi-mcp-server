import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

export function registerEventTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_queued_jobs',
    {
      title: 'List queued jobs',
      description:
        'List queued automation jobs for an executor. PiP=PiFlask, BE=backend. Use to check pending, running, or failed jobs.',
      inputSchema: {
        executor: z.enum(['PiP', 'BE']).describe('Executor type'),
        status: z.enum(['INIT', 'INPR', 'SUCC', 'FAIL']).optional().describe('Filter by job status'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ executor, status }) => {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      return client.get(`/v1/event/getQueuedJobs/${executor}`, params);
    }),
  );

  server.registerTool(
    'trigger_event',
    {
      title: 'Trigger event',
      description:
        'Manually trigger a scheduled event (e.g. SCHEDULE_PROCESSING, RECOM_GENERATOR, BILLING_INGESTION). Requires WRITE access.',
      inputSchema: {
        name: z.string().describe('Event name, e.g. SCHEDULE_PROCESSING'),
        frequency: z.string().optional().describe('Cron expression or frequency string'),
        inputJson: z.record(z.unknown()).optional().describe('Optional input payload for the event'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    wrapTool(async ({ name, frequency, inputJson }) =>
      client.post('/v1/event/trigger', { name, frequency, inputJson }),
    ),
  );

  server.registerTool(
    'list_schedules',
    {
      title: 'List VM schedules',
      description:
        'List configured VM start/stop/resize schedules for a project.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        status: z.enum(['ACTIVE', 'INACTIVE', 'PAUSED']).optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, status }) => {
      const params: Record<string, string> = { projectId };
      if (status) params.status = status;
      return client.get('/v1/schedule', params);
    }),
  );

  server.registerTool(
    'get_schedule',
    {
      title: 'Get schedule',
      description: 'Get a single VM schedule including attached instances and window configuration.',
      inputSchema: {
        scheduleId: z.string().describe('Schedule ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ scheduleId }) => client.get(`/v1/schedule/${scheduleId}`)),
  );

  server.registerTool(
    'list_scheduler_dashboard',
    {
      title: 'Get scheduler dashboard',
      description:
        'Get scheduler execution dashboard: recent runs, success/failure counts, compliance, projected savings, and next scheduled times.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId }) => client.get('/v1/scheduler-dashboard', { projectId })),
  );

  server.registerTool(
    'list_activity_log',
    {
      title: 'List activity log',
      description: 'Get the audit activity log for a workspace or project.',
      inputSchema: {
        workspaceId: z.string().optional().describe('Workspace ID'),
        projectId: z.string().optional().describe('Project ID'),
        limit: z.number().int().min(1).max(200).default(50).describe('Max records to return'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId, projectId, limit }) => {
      const params: Record<string, string | number> = { limit };
      if (workspaceId) params.workspaceId = workspaceId;
      if (projectId) params.projectId = projectId;
      return client.get('/v1/activity-log', params);
    }),
  );
}
