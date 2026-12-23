/**
 * @bit-a11y/a11y-quality – run-command.ts
 * Shared synchronous command runner for CI helper scripts.
 */

import { spawnSync } from 'child_process';

export interface RunCommandOptions {
  capture?: boolean;
  maxBuffer?: number;
  timeout?: number;
}

export interface RunCommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export function runCommand(
  label: string,
  command: string,
  args: string[],
  cwd: string,
  options: RunCommandOptions = {}
): RunCommandResult {
  const capture = options.capture === true;
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf-8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    maxBuffer: options.maxBuffer,
    timeout: options.timeout,
    shell: process.platform === 'win32',
  });

  if (result.error) {
    console.error(`${label}: failed to start ${command}: ${result.error.message}`);
    return { exitCode: 1, stdout: '', stderr: '' };
  }

  return {
    exitCode: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}
