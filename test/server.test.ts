import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it, vi } from 'vitest';
import type { CloudPiClient } from '../src/client.js';
import type { CloudPiConfig } from '../src/config.js';
import { createCloudPiServer } from '../src/server.js';

const config: CloudPiConfig = {
  baseUrl: 'https://api.example.test',
  token: 'test-token',
  timeoutMs: 5000,
  apiPrefix: '',
  transport: 'stdio',
  httpHost: '127.0.0.1',
  httpPort: 3333,
};

function mockClient(overrides: Partial<CloudPiClient> = {}): CloudPiClient {
  return {
    get: vi.fn().mockResolvedValue({ items: [] }),
    post: vi.fn().mockResolvedValue({ ok: true }),
    put: vi.fn().mockResolvedValue({ ok: true }),
    patch: vi.fn().mockResolvedValue({ ok: true }),
    ...overrides,
  };
}

async function connect(clientApi: CloudPiClient) {
  const server = createCloudPiServer({ config, client: clientApi });
  const mcpClient = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), mcpClient.connect(clientTransport)]);
  return { server, mcpClient };
}

describe('CloudPi MCP server', () => {
  it('lists tools, prompts, and resources', async () => {
    const { mcpClient, server } = await connect(mockClient());

    const tools = await mcpClient.listTools();
    const names = tools.tools.map((tool) => tool.name).sort();

    expect(names).toContain('list_workspaces');
    expect(names).toContain('run_cost_query');
    expect(names).toContain('list_budgets');
    expect(names).toContain('list_recommendations');
    expect(names).toContain('list_policies');
    expect(names).toContain('query_tag_compliance');
    expect(names).toContain('trigger_event');
    expect(names).toContain('search_audit_logs');
    expect(names).toContain('create_task');
    expect(names.length).toBeGreaterThanOrEqual(40);

    const prompts = await mcpClient.listPrompts();
    expect(prompts.prompts.map((prompt) => prompt.name)).toEqual(
      expect.arrayContaining([
        'analyze_spend',
        'review_budgets',
        'optimization_opportunities',
        'tag_compliance',
        'governance_health',
      ]),
    );

    const resources = await mcpClient.listResources();
    expect(resources.resources.map((resource) => resource.uri)).toEqual(
      expect.arrayContaining(['cloudpi://status', 'cloudpi://guide', 'cloudpi://workspaces']),
    );

    await mcpClient.close();
    await server.close();
  });

  it('calls list_workspaces through the CloudPi client', async () => {
    const api = mockClient({
      get: vi.fn().mockResolvedValue({ workspaces: [{ id: 'ws-1', name: 'Finance' }] }),
    });
    const { mcpClient, server } = await connect(api);

    const result = await mcpClient.callTool({ name: 'list_workspaces', arguments: {} });
    expect(result.isError).toBeFalsy();
    const text = (result.content[0] as { type: string; text: string }).text;
    expect(text).toContain('Finance');
    expect(api.get).toHaveBeenCalledWith('/v1/workspace');

    await mcpClient.close();
    await server.close();
  });

  it('returns isError when the CloudPi API fails', async () => {
    const api = mockClient({
      get: vi.fn().mockRejectedValue(new Error('CloudPi API error 401: unauthorized')),
    });
    const { mcpClient, server } = await connect(api);

    const result = await mcpClient.callTool({
      name: 'get_project',
      arguments: { projectId: 'proj-1' },
    });
    expect(result.isError).toBe(true);
    expect((result.content[0] as { text: string }).text).toContain('401');

    await mcpClient.close();
    await server.close();
  });

  it('posts write-tool payloads and reads the status resource', async () => {
    const api = mockClient({
      post: vi.fn().mockResolvedValue({ id: 'task-9' }),
      get: vi.fn().mockResolvedValue([{ id: 'ws-1' }]),
    });
    const { mcpClient, server } = await connect(api);

    const created = await mcpClient.callTool({
      name: 'create_task',
      arguments: { projectId: 'p1', title: 'Tag missing Environment' },
    });
    expect(created.isError).toBeFalsy();
    expect(api.post).toHaveBeenCalledWith('/v1/task', expect.objectContaining({
      projectId: 'p1',
      title: 'Tag missing Environment',
    }));

    const status = await mcpClient.readResource({ uri: 'cloudpi://status' });
    expect(status.contents[0].text).toContain('https://api.example.test');
    expect(status.contents[0].text).toContain('"authConfigured": true');

    const prompt = await mcpClient.getPrompt({
      name: 'analyze_spend',
      arguments: { projectId: 'p1', question: 'Why did S3 grow?' },
    });
    expect(prompt.messages[0].content).toMatchObject({
      type: 'text',
      text: expect.stringContaining('Why did S3 grow?'),
    });

    await mcpClient.close();
    await server.close();
  });
});
