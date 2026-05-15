import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { api } from '../client.js';

export function registerTagTools(server: McpServer): void {

  server.tool(
    'list_tag_strategy_keys',
    'List tag governance strategy keys (naming standards) for a workspace.',
    { workspaceId: z.string().describe('Workspace ID') },
    async ({ workspaceId }) => {
      const { data } = await api.get('/v1/tagGovernance/strategyKeys', {
        params: { workspaceId },
      });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'create_tag_strategy_key',
    'Create a tag governance strategy key to enforce naming standards (e.g. Environment must match prod|staging|dev).',
    {
      workspaceId: z.string().describe('Workspace ID'),
      keyName: z.string().describe('Tag key name, e.g. "Environment"'),
      regexPattern: z.string().optional().describe('Regex for allowed values'),
      allowedValues: z.array(z.string()).optional().describe('Explicit list of allowed values'),
      complianceRules: z.record(z.unknown()).optional().describe('Additional compliance rule config'),
    },
    async ({ workspaceId, keyName, regexPattern, allowedValues, complianceRules }) => {
      const { data } = await api.post('/v1/tagGovernance/strategyKeys', {
        workspaceId,
        key_name: keyName,
        regex_pattern: regexPattern,
        allowed_values: allowedValues,
        compliance_rules: complianceRules,
      });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

  server.tool(
    'query_tag_compliance',
    'Query resources for tag compliance against strategy keys. Returns resources with compliance status and violations.',
    {
      projectId: z.string().describe('Project ID'),
      strategyKeyIds: z.array(z.string()).optional().describe('Specific strategy key IDs to check'),
      ruleExpressions: z.record(z.unknown()).optional().describe('Additional rule filter expressions'),
    },
    async ({ projectId, strategyKeyIds, ruleExpressions }) => {
      const { data } = await api.post('/v1/tagGovernance/query', {
        projectId,
        strategy_key_ids: strategyKeyIds,
        ...ruleExpressions,
      });
      return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
    },
  );

}
