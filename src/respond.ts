export interface TextContent {
  type: 'text';
  text: string;
}

export interface ToolResult {
  [key: string]: unknown;
  content: TextContent[];
  isError?: boolean;
}

export function jsonResult(data: unknown): ToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

export function errorResult(err: unknown): ToolResult {
  return {
    content: [{ type: 'text', text: errorMessage(err) }],
    isError: true,
  };
}

export function wrapTool<T>(handler: (args: T) => Promise<unknown>) {
  return async (args: T): Promise<ToolResult> => {
    try {
      return jsonResult(await handler(args));
    } catch (err) {
      return errorResult(err);
    }
  };
}
