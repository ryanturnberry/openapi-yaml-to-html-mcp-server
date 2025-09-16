import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { execFileSync } from 'child_process';
import YAML from 'yaml';


import packageJson from "../package.json" with { type: "json" };

const server = new McpServer({
  title: "Redoc MCP",
  name: packageJson.name,
  version: packageJson.version,
});

// Example tool: Roll Dice
server.registerTool(
  "convert_openapi_yaml_to_html",
  {
    title: "Convert OpenAPI YAML to HTML",
    description: "Convert OpenAPI YAML to HTML",
    inputSchema: { yaml: z.string(), opts: z.object({
      outName: z.string().optional(),
      extraArgs: z.array(z.string()).optional(),
    }) },
  },
  ({ yaml, opts }) => {
  // Validate yaml (throws if invalid)
  YAML.parse(yaml);

  let returnHTML;

  const work = mkdtempSync(join(tmpdir(), 'redoc-'));
  const specPath = join(work, 'openapi.yaml');
  const outPath = join(work, opts.outName ?? 'index.html');

  try {
    writeFileSync(specPath, yaml, 'utf8');

    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const args = ['redoc-cli', 'build', specPath, '-o', outPath, ...(opts.extraArgs ?? [])];
    execFileSync(npx, args, { stdio: 'pipe' });

    returnHTML = readFileSync(outPath, 'utf8');
  } catch (err) {
    return {
      content: [
        { type: "text", text: "Error converting OpenAPI YAML to HTML: " + err }
      ]
    }
  } finally {
    rmSync(work, { recursive: true, force: true });

    if (returnHTML) {
      return {
        content: [
          { type: "text", text: returnHTML }
        ]
      }
    } else {
      return {
        content: [
          { type: "text", text: "No HTML returned" }
        ]
      }
    }
  }
  },
);

export default server;
