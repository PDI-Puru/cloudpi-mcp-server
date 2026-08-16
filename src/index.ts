#!/usr/bin/env node
import { createServer } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { assertAuthConfigured, loadConfig, type CloudPiConfig } from './config.js';
import { createCloudPiServer } from './server.js';

async function startStdio(config: CloudPiConfig): Promise<void> {
  const server = createCloudPiServer({ config });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('CloudPi MCP server running on stdio');
}

async function startHttp(config: CloudPiConfig): Promise<void> {
  const httpServer = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, mcp-session-id',
      });
      res.end();
      return;
    }

    if (url.pathname !== '/mcp' && url.pathname !== '/') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }

    const server = createCloudPiServer({ config });
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await server.connect(transport);
    await transport.handleRequest(req, res);
  });

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(config.httpPort, config.httpHost, () => resolve());
  });

  console.error(`CloudPi MCP server listening on http://${config.httpHost}:${config.httpPort}/mcp`);
}

async function main(): Promise<void> {
  const config = loadConfig();
  assertAuthConfigured(config);

  if (config.transport === 'http') {
    await startHttp(config);
    return;
  }

  await startStdio(config);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
