import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { CloudPiClient } from '../client.js';
import { wrapTool } from '../respond.js';

export function registerTagTools(server: McpServer, client: CloudPiClient): void {
  server.registerTool(
    'list_tag_strategy_keys',
    {
      title: 'List tag strategy keys',
      description:
        'List tag governance strategy keys (naming standards) for a workspace.',
      inputSchema: {
        workspaceId: z.string().describe('Workspace ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId }) =>
      client.get('/v1/tagGovernance/strategyKeys', { workspaceId }),
    ),
  );

  server.registerTool(
    'create_tag_strategy_key',
    {
      title: 'Create tag strategy key',
      description:
        'Create a tag governance strategy key to enforce naming standards (e.g. Environment must match prod|staging|dev). Requires WRITE access.',
      inputSchema: {
        workspaceId: z.string().describe('Workspace ID'),
        keyName: z.string().describe('Tag key name, e.g. Environment'),
        regexPattern: z.string().optional().describe('Regex for allowed values'),
        allowedValues: z.array(z.string()).optional().describe('Explicit list of allowed values'),
        complianceRules: z.record(z.unknown()).optional().describe('Additional compliance rule config'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId, keyName, regexPattern, allowedValues, complianceRules }) =>
      client.post('/v1/tagGovernance/strategyKeys', {
        workspaceId,
        key_name: keyName,
        regex_pattern: regexPattern,
        allowed_values: allowedValues,
        compliance_rules: complianceRules,
      }),
    ),
  );

  server.registerTool(
    'query_tag_compliance',
    {
      title: 'Query tag compliance',
      description:
        'Query resources for tag compliance against strategy keys. Returns resources with compliance status and violations.',
      inputSchema: {
        projectId: z.string().describe('Project ID'),
        strategyKeyIds: z.array(z.string()).optional().describe('Specific strategy key IDs to check'),
        ruleExpressions: z.record(z.unknown()).optional().describe('Additional rule filter expressions'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ projectId, strategyKeyIds, ruleExpressions }) =>
      client.post('/v1/tagGovernance/query', {
        projectId,
        strategy_key_ids: strategyKeyIds,
        ...ruleExpressions,
      }),
    ),
  );

  server.registerTool(
    'list_virtual_tags',
    {
      title: 'List virtual tags',
      description:
        'List organization-wide virtual tags (standard keys) and optionally discovered cloud tags.',
      inputSchema: {
        workspaceId: z.string().describe('Workspace ID'),
        includeCloudTags: z.boolean().optional().describe('Also return discovered cloud tags'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId, includeCloudTags }) =>
      client.get('/v1/tagGovernance/virtualTags', {
        workspaceId,
        includeCloudTags: includeCloudTags === true ? 'true' : undefined,
      }),
    ),
  );

  server.registerTool(
    'get_tag_compliance_dashboard',
    {
      title: 'Get tag compliance dashboard',
      description:
        'Get tag compliance KPIs and per-project coverage: tagged/untagged counts, coverage %, and allocated cost.',
      inputSchema: {
        workspaceId: z.string().optional().describe('Workspace ID'),
        projectId: z.string().optional().describe('Project ID'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    wrapTool(async ({ workspaceId, projectId }) => {
      const params: Record<string, string> = {};
      if (workspaceId) params.workspaceId = workspaceId;
      if (projectId) params.projectId = projectId;
      return client.get('/v1/tagGovernance/compliance', params);
    }),
  );
}
