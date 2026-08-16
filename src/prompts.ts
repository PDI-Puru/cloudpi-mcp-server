import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'analyze_spend',
    {
      title: 'Analyze cloud spend',
      description: 'Walk through CloudPi cost analysis for a project or workspace.',
      argsSchema: {
        projectId: z.string().optional().describe('Project ID if already known'),
        question: z.string().optional().describe('The spend question to answer'),
      },
    },
    async ({ projectId, question }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              'Analyze CloudPi cloud spend.',
              projectId ? `Focus on project ${projectId}.` : 'Discover workspaces and projects first.',
              question ? `Question: ${question}` : 'Summarize top services, trends, and anomalies.',
              '',
              'Use list_workspaces / list_projects if IDs are unknown.',
              'Then list_billing_views, run_cost_query, get_forecast, and list_cost_anomalies.',
              'Report amounts in the workspace currency from get_workspace.',
              'Prefer EFFECTIVE cost for optimization commentary and BILLED for chargeback.',
            ].join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'review_budgets',
    {
      title: 'Review budgets',
      description: 'Compare allocated budget vs spend and forecast.',
      argsSchema: {
        projectId: z.string().optional().describe('Project ID if already known'),
      },
    },
    async ({ projectId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              'Review CloudPi budgets versus actual spend and forecast.',
              projectId ? `Start with get_budget for project ${projectId}.` : 'Use list_budgets after discovering projects.',
              'Flag projects that are off-track or whose projection exceeds allocation.',
              'Do not lock or create budgets unless I explicitly ask.',
            ].join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'optimization_opportunities',
    {
      title: 'Find optimization opportunities',
      description: 'Review recommendations and True Savings.',
      argsSchema: {
        projectId: z.string().optional().describe('Project ID if already known'),
      },
    },
    async ({ projectId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              'Find CloudPi cost-optimization opportunities.',
              projectId ? `Project: ${projectId}.` : 'Discover projects first.',
              'Call get_recommendation_summary, list_recommendations, get_true_savings, and get_savings_filter_options.',
              'Prioritize HIGH priority, high estimated savings, and NOT_REMEDIATED items.',
              'Note whether a workflow exists before suggesting remediation.',
            ].join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'tag_compliance',
    {
      title: 'Review tag compliance',
      description: 'Check tag governance coverage and violations.',
      argsSchema: {
        workspaceId: z.string().optional(),
        projectId: z.string().optional(),
      },
    },
    async ({ workspaceId, projectId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              'Review CloudPi tag governance and compliance.',
              workspaceId ? `Workspace: ${workspaceId}.` : 'Discover the workspace first.',
              projectId ? `Project: ${projectId}.` : 'Review coverage across projects.',
              'Use list_tag_strategy_keys, list_virtual_tags, get_tag_compliance_dashboard, and query_tag_compliance.',
              'Summarize untagged cost, coverage %, and suggested tasks. Do not create tasks unless asked.',
            ].join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'governance_health',
    {
      title: 'Check governance health',
      description: 'Review policies, workflows, scheduler, and failed jobs.',
      argsSchema: {
        projectId: z.string().describe('Project ID'),
      },
    },
    async ({ projectId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Check CloudPi governance and automation health for project ${projectId}.`,
              'Use get_project_health, list_policies, list_workflows, list_scheduler_dashboard, and list_queued_jobs.',
              'Highlight inactive policies, workflows without recent success, failed jobs, and low scheduler compliance.',
              'Do not trigger events or update workflows unless I explicitly ask.',
            ].join('\n'),
          },
        },
      ],
    }),
  );
}
