// Lance `next dev` avec NEXT_PUBLIC_API_URL=http://localhost:3999 (ou MOCK_PORT),
// de façon cross-platform (Windows inclus — pas de syntaxe VAR=... npm run dev).
// Usage : terminal 1 -> npm run mock ; terminal 2 -> npm run dev:mock
import { spawn } from 'node:child_process';

const port = process.env.MOCK_PORT ?? '3999';
const child = spawn('npx', ['next', 'dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: true, // Windows : résout npx.cmd
  env: { ...process.env, NEXT_PUBLIC_API_URL: `http://localhost:${port}` },
});
child.on('exit', (code) => process.exit(code ?? 0));
