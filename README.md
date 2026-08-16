# CloudPi FinOps MCP Server

Model Context Protocol server for [CloudPi](https://cloudpi.ai/), the multi-cloud FinOps platform from PurpleData. It exposes workspaces, cost, budgets, recommendations, tag governance, policies, workflows, and automation as tools that Cursor, Claude Desktop, and other MCP clients can call.

## What it does

An assistant can:

- Discover workspaces, projects, and project groups
- Query billing views, run cost queries, forecasts, and anomaly lists
- Review budgets vs spend and create or lock budgets
- Inspect True Savings and optimization recommendations
- Check tag strategy keys, virtual tags, and compliance
- List policies and workflows, and update workflow rules
- Inspect VM schedules, queued jobs, tasks, tickets, and audit logs

Call `list_workspaces` or `list_projects` first to obtain IDs. Cost amounts use the workspace currency from `get_workspace`. Dates are ISO-8601 UTC.

## Requirements

- Node.js 20 or later
- A CloudPi JWT or API token with access to the target workspace

## Setup

```bash
npm install
cp .env.example .env
# edit .env with CLOUDPI_BASE_URL and CLOUDPI_JWT_TOKEN
npm run build
```

## Run

Stdio (default — used by Cursor and Claude Desktop):

```bash
npm start
```

Streamable HTTP (for remote MCP clients):

```bash
CLOUDPI_MCP_TRANSPORT=http CLOUDPI_MCP_HTTP_PORT=3333 npm start
```

The HTTP listener serves `POST /mcp`.

## Cursor

Add this to Cursor MCP settings (`~/.cursor/mcp.json` or project `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "cloudpi": {
      "command": "node",
      "args": ["/absolute/path/to/cloudpi-mcp-server/dist/index.js"],
      "env": {
        "CLOUDPI_BASE_URL": "https://api.cloudpi.ai",
        "CLOUDPI_JWT_TOKEN": "<your-token>"
      }
    }
  }
}
```

If your CloudPi API is mounted at `/api/v1`, also set `"CLOUDPI_API_PREFIX": "/api"`.

## Claude Desktop

```json
{
  "mcpServers": {
    "cloudpi": {
      "command": "node",
      "args": ["/absolute/path/to/cloudpi-mcp-server/dist/index.js"],
      "env": {
        "CLOUDPI_BASE_URL": "https://api.cloudpi.ai",
        "CLOUDPI_JWT_TOKEN": "<your-token>"
      }
    }
  }
}
```

## Environment

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `CLOUDPI_BASE_URL` | yes | `http://localhost:5001` | API origin, no trailing slash |
| `CLOUDPI_JWT_TOKEN` | yes | empty | Bearer token (`CLOUDPI_API_TOKEN` also accepted) |
| `CLOUDPI_API_PREFIX` | no | empty | Prepended to `/v1/...` paths (use `/api` for `/api/v1`) |
| `CLOUDPI_TIMEOUT_MS` | no | `30000` | HTTP timeout |
| `CLOUDPI_MCP_TRANSPORT` | no | `stdio` | `stdio` or `http` |
| `CLOUDPI_MCP_HTTP_HOST` | no | `127.0.0.1` | HTTP bind host |
| `CLOUDPI_MCP_HTTP_PORT` | no | `3333` | HTTP bind port |

## Tools

Read-only tools are safe to call freely. Write tools need CloudPi WRITE RBAC on the relevant menu.

### Organization

`list_workspaces`, `get_workspace`, `list_projects`, `get_project`, `get_project_health`, `list_project_groups`

### Cost

`list_billing_views`, `get_billing_view`, `list_billing_views_by_workspace`, `run_cost_query`, `get_forecast`, `list_cost_anomalies`, `get_savings_filter_options`, `get_true_savings`, `query_true_savings`

### Budgets

`list_budgets`, `get_budget`, `create_budget` (write), `lock_budget` (write)

### Recommendations

`list_recommendations`, `get_recommendation`, `get_recommendation_summary`, `update_recommendation_status` (write)

### Governance

`list_policies`, `get_policy`, `list_workflows`, `get_workflow`, `update_workflow` (write), `list_cost_allocation_rules`

### Tags

`list_tag_strategy_keys`, `create_tag_strategy_key` (write), `query_tag_compliance`, `list_virtual_tags`, `get_tag_compliance_dashboard`

### Automation

`list_queued_jobs`, `trigger_event` (write), `list_schedules`, `get_schedule`, `list_scheduler_dashboard`, `list_activity_log`

### Operations

`list_tasks`, `get_task`, `create_task` (write), `list_tickets`, `search_audit_logs`

## Resources and prompts

| Resource | URI |
| --- | --- |
| Server status (no secrets) | `cloudpi://status` |
| Assistant usage guide | `cloudpi://guide` |
| Live workspace list | `cloudpi://workspaces` |

Prompts: `analyze_spend`, `review_budgets`, `optimization_opportunities`, `tag_compliance`, `governance_health`.

## Development

```bash
npm run dev          # tsx watch on stdio
npm run typecheck
npm test
npm run build
```

## API notes

Tool routes follow CloudPi's REST surface (`/v1/...`). `search_audit_logs` uses the documented `/api/v1/audit-logs` endpoints and is not prefixed. Product concepts (workspaces, billing views, True Savings, virtual tags, VM scheduler) match [CloudPi docs](https://doc.cloudpi.ai/).
