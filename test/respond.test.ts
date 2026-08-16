import { describe, expect, it } from 'vitest';
import { errorResult, jsonResult, wrapTool } from '../src/respond.js';

describe('respond helpers', () => {
  it('serializes JSON payloads', () => {
    expect(jsonResult({ a: 1 })).toEqual({
      content: [{ type: 'text', text: '{\n  "a": 1\n}' }],
    });
  });

  it('marks errors for the MCP client', () => {
    expect(errorResult(new Error('boom'))).toEqual({
      content: [{ type: 'text', text: 'boom' }],
      isError: true,
    });
  });

  it('wraps handler success and failure', async () => {
    const ok = wrapTool(async (args: { id: string }) => ({ id: args.id }));
    await expect(ok({ id: 'p1' })).resolves.toMatchObject({
      content: [{ type: 'text', text: expect.stringContaining('p1') }],
    });

    const fail = wrapTool(async () => {
      throw new Error('CloudPi API error 401: unauthorized');
    });
    await expect(fail({})).resolves.toEqual({
      content: [{ type: 'text', text: 'CloudPi API error 401: unauthorized' }],
      isError: true,
    });
  });
});
