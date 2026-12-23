/**
 * @bit-a11y/act-lookup — MCP Server Entry Point
 * Runs the ACT lookup skill as an MCP server over stdio
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { z } from 'zod';
import { ACTLookupSkill, skillDefinition } from './index.js';
import type { ACTSearchOptions } from './types.js';
import { createMcpServer, createToolErrorResult, runMcpServer } from '@bit-a11y/a11y-quality-shared';

const AliasSchema = z.object({ alias: z.string().min(1) });
const ClauseSchema = z.object({ clause: z.string().min(1) });
const HeuristicSchema = z.object({ number: z.number().int().min(1).max(10) });
const HeuristicOverrideSchema = z.object({ alias: z.string().min(1), heuristic_number: z.number().int().min(1).max(10) });
const SearchSchema = z.object({
  query: z.string().optional(),
  clause: z.string().optional(),
  principle: z.string().optional(),
  audience: z.string().optional(),
});

// Create skill instance (load from GitHub by default)
const skill = new ACTLookupSkill({ source: 'github' });

// Create MCP server
const server = createMcpServer(Server, 'act-lookup');

// Tool definitions from skillDefinition
const TOOLS = skillDefinition.tools;

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, () => {
  return { tools: TOOLS };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Ensure skill is initialized
    if (!skill['loader']?.isLoaded?.()) {
      await skill.initialize();
    }

    switch (name) {
      case 'act_search': {
        const result = await skill.search(SearchSchema.parse(args) as ACTSearchOptions);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }
      case 'act_get_consideration': {
        const { alias } = AliasSchema.parse(args);
        const result = await skill.getByAlias(alias);
        if (!result) {
          return {
            content: [{ type: 'text', text: `Consideration not found: ${alias}` }],
            isError: true,
          };
        }
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }
      case 'act_get_by_clause': {
        const { clause } = ClauseSchema.parse(args);
        const results = await skill.getByClause(clause);
        return {
          content: [{ type: 'text', text: JSON.stringify(results, null, 2) }],
        };
      }
      case 'act_get_strategies': {
        const { alias } = AliasSchema.parse(args);
        const strategies = await skill.getStrategies(alias);
        return {
          content: [{ type: 'text', text: JSON.stringify(strategies, null, 2) }],
        };
      }
      case 'act_get_interaction_contexts': {
        const { alias } = AliasSchema.parse(args);
        const contexts = await skill.getInteractionContexts(alias);
        return {
          content: [{ type: 'text', text: JSON.stringify(contexts, null, 2) }],
        };
      }
      case 'act_get_assistive_tech': {
        const { alias } = AliasSchema.parse(args);
        const at = await skill.getAssistiveTech(alias);
        return {
          content: [{ type: 'text', text: JSON.stringify(at, null, 2) }],
        };
      }
      case 'act_get_heuristic': {
        const { number } = HeuristicSchema.parse(args);
        const heuristic = await skill.getHeuristic(number);
        if (!heuristic) {
          return {
            content: [{ type: 'text', text: `Heuristic not found: ${number}` }],
            isError: true,
          };
        }
        return {
          content: [{ type: 'text', text: JSON.stringify(heuristic, null, 2) }],
        };
      }
      case 'act_get_heuristic_override': {
        const { alias, heuristic_number } = HeuristicOverrideSchema.parse(args);
        const override = await skill.getHeuristicOverride(alias, heuristic_number);
        return {
          content: [{ type: 'text', text: override ? JSON.stringify({ alias, heuristic_number, override }, null, 2) : 'No override found' }],
        };
      }
      case 'act_get_checklist': {
        const { alias } = AliasSchema.parse(args);
        const checklist = await skill.getChecklist(alias);
        return {
          content: [{ type: 'text', text: JSON.stringify(checklist, null, 2) }],
        };
      }
      case 'act_list_aliases': {
        const aliases = await skill.getAliases();
        return {
          content: [{ type: 'text', text: JSON.stringify(aliases, null, 2) }],
        };
      }
      case 'act_list_clauses': {
        const clauses = await skill.getClauses();
        return {
          content: [{ type: 'text', text: JSON.stringify(clauses, null, 2) }],
        };
      }
      case 'act_repository_info': {
        const info = await skill.getRepositoryInfo();
        return {
          content: [{ type: 'text', text: JSON.stringify(info, null, 2) }],
        };
      }
      case 'act_get_shared': {
        const shared = await skill.getShared();
        return {
          content: [{ type: 'text', text: JSON.stringify(shared, null, 2) }],
        };
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return createToolErrorResult(error);
  }
});

runMcpServer(server, () => new StdioServerTransport(), 'act-lookup MCP server running on stdio');