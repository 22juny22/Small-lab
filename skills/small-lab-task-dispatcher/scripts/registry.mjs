import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateRegistry } from './dispatch-core.mjs';

const skillRoot = fileURLToPath(new URL('../', import.meta.url));
async function exists(file) {
  try { await access(file); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

export async function resolveRegistry(project, explicitPath) {
  let registryPath = explicitPath ? path.resolve(explicitPath) : path.join(project, 'config', 'team-registry.json');
  if (!await exists(registryPath)) {
    if (explicitPath) throw new Error('Explicit registry does not exist; no fallback used');
    if (await exists(path.join(project, 'app', 'SmallLab.cs')) || await exists(path.join(project, 'skills', 'small-lab', 'references', 'teams.md')))
      throw new Error('Existing office configuration detected: inspect it and create config/team-registry.json before using a fallback');
    registryPath = path.join(skillRoot, 'assets', 'fallback-team-registry.json');
  }
  const registry = JSON.parse((await readFile(registryPath, 'utf8')).replace(/^\uFEFF/, ''));
  const errors = validateRegistry(registry);
  if (errors.length) throw new Error(errors.join('\n'));
  return { registry, registryPath };
}
