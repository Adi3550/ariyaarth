// Puts the live version on the `main` branch, which Render serves as plain files. Run only after the owner approves.
//   npm run release            builds and commits to a local `main`
//   git push origin main       makes it public
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
if (run('git', ['status', '--porcelain'])) throw new Error('Commit your changes first.');
const source = run('git', ['rev-parse', '--short', 'HEAD']);
run('npm', ['run', 'build:live']);

const out = mkdtempSync(join(tmpdir(), 'ariyaarth-'));
run('git', ['fetch', 'origin', 'main']);
run('git', ['worktree', 'add', '--force', '-B', 'main', out, 'origin/main']);
try {
  run('git', ['rm', '-rq', '.'], out);
  cpSync('dist', out, { recursive: true });
  // Without a database the admin page and the catalogue have nothing to show.
  if (!process.env.PUBLIC_SUPABASE_URL) for (const f of ['admin', 'catalogue.pdf']) rmSync(join(out, f), { recursive: true, force: true });
  if (!existsSync(join(out, 'index.html'))) throw new Error('The build is empty.');
  run('git', ['add', '-A'], out);
  run('git', ['commit', '-m', `Release ${source}`, '-m', process.env.RELEASE_NOTE ?? 'Built from the redesign branch'], out);
  console.log(`Release ${source} is ready on main: ${readdirSync(out).length} items. Publish with: git push origin main`);
} finally {
  run('git', ['worktree', 'remove', '--force', out]);
}
