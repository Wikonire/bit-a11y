import { z } from 'zod';

export const GuidepupConfigSchema = z.object({
    serverPath: z.string().default('node'),
    serverArgs: z.array(z.string()).default(['dist/guidepup-mcp/index.js']),
    mode: z.enum(['virtual', 'real']).default('virtual'),
    defaultScreenReader: z.enum(['voiceover', 'nvda']).optional(),
});

export type GuidepupConfig = z.infer<typeof GuidepupConfigSchema>;

export const GuidepupStartSchema = z.object({
    html: z.string().optional(),
    url: z.string().url().optional(),
    screenReader: z.enum(['voiceover', 'nvda']).optional(),
});

export const GuidepupActionSchema = z.object({
    action: z.enum(['next', 'previous', 'act', 'click', 'type', 'press', 'interact', 'stopInteracting']),
    selector: z.string().optional(),
    text: z.string().optional(),
    key: z.string().optional(),
    screenReader: z.enum(['voiceover', 'nvda']).optional(),
});

export const GuidepupQuerySchema = z.object({
    query: z.enum(['lastSpoken', 'spokenLog', 'itemText', 'itemTextLog', 'commands']),
    screenReader: z.enum(['voiceover', 'nvda']).optional(),
});