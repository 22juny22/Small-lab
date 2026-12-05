import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePlan, validateRegistry } from './dispatch-core.mjs';
import { buildPreview } from './render-preview.mjs';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = async file => JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/,''));
const exists = async file => { try { await access(file); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; } };
function parse(argv) { const [command, ...rest] = argv, options = {}; for (let i=0;i<rest.length;i+=2) { if (!['--input','--registry','--project-root','--plan','--out'].includes(rest[i]) || !rest[i+1] || rest[i+1].startsWith('--') || options[rest[i]]) throw new Error('Invalid or duplicate option: '+rest[i]); options[rest[i]] = rest[i+1]; } return { command, options }; }
const requireOption = (options, key) => { if (!options[key]) throw new Error(`Missing ${key}`); return path.resolve(options[key]); };

async function main() {
  const { command, options } = parse(process.argv.slice(2));
  const allowed = {init:['--input','--project-root','--registry','--out'],validate:['--plan'],build:['--plan','--out']}[command];
  if (allowed) for (const key of Object.keys(options)) if (!allowed.includes(key)) throw new Error(`${command} does not accept ${key}; a plan retains its registry snapshot`);
  if (command === 'init') {
    const input = requireOption(options, '--input'), out = requireOption(options, '--out');
    const project = requireOption(options, '--project-root');
    let registryPath = options['--registry'] ? path.resolve(options['--registry']) : path.join(project, 'config', 'team-registry.json');
    if (!await exists(registryPath)) {
      if (options['--registry']) throw new Error('Explicit registry does not exist; no fallback used');
      if (await exists(path.join(project,'app','SmallLab.cs')) || await exists(path.join(project,'skills','small-lab','references','teams.md'))) throw new Error('Existing office configuration detected: inspect it and create config/team-registry.json before using a fallback');
      registryPath = path.join(skillRoot, 'assets', 'fallback-team-registry.json');
    }
    const registry = await readJSON(registryPath), errors = validateRegistry(registry);
    if (errors.length) throw new Error(errors.join('\n'));
    const raw = await readFile(input, 'utf8');
    if (!raw.trim()) throw new Error('Input is empty');
    const scaffold = { schema_version:'1.0', mode:'preview', original_user_prompt:raw, sources:[{source_id:'USER-001',kind:'original',text:raw}], project_goal:'', registry_snapshot:registry, requirements:[],tasks:[],open_questions:[],coordinator_notes:[`Registry source path: ${registryPath}`, 'Incomplete scaffold: semantic intent extraction by the coordinator is required before build.'] };
    await mkdir(path.dirname(out), { recursive:true });
    await writeFile(out, JSON.stringify(scaffold,null,2)+'\n', { encoding:'utf8',flag:'wx' });
    console.log('Created incomplete scaffold. No AI or assigned task was executed.'); return;
  }
  if (!['validate','build'].includes(command)) throw new Error('Usage: dispatch.mjs init|validate|build --input raw.txt --project-root . --plan plan.json --out new-path [--registry registry.json]');
  const plan = await readJSON(requireOption(options,'--plan'));
  const errors = validatePlan(plan);
  if (errors.length) throw new Error(errors.join('\n'));
  if (command === 'validate') { console.log('PASS: structural validation only; semantic completeness and routing are not proven.'); return; }
  const out = requireOption(options, '--out'), result = buildPreview(plan);
  await mkdir(path.dirname(out), { recursive:true });
  await mkdir(out); // Refuse an existing directory; never overwrite a previous preview.
  await writeFile(path.join(out,'dispatch-plan.json'), JSON.stringify(result.plan,null,2)+'\n', {encoding:'utf8',flag:'wx'});
  await writeFile(path.join(out,'dispatch-preview.md'), result.markdown, {encoding:'utf8',flag:'wx'});
  console.log(`Preview saved: ${out}\nNo team, model, reviewer, or assigned work was executed.`);
}

main().catch(error => { console.error(error.message); process.exitCode=1; });
