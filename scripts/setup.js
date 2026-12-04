/**
 * One-time setup helper, run by `npm run setup`.
 * WHY a Node script instead of `cp`? `cp` does not exist in Windows cmd.exe,
 * but Node runs the same everywhere, so beginners on Windows get the same result.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pairs = [
  ['server/.env.example', 'server/.env'],
  ['client/.env.example', 'client/.env'],
];

for (const [example, target] of pairs) {
  const from = path.join(root, example);
  const to = path.join(root, target);
  if (!fs.existsSync(from)) continue;
  if (fs.existsSync(to)) {
    console.log(`✔ ${target} already exists (left unchanged)`);
  } else {
    fs.copyFileSync(from, to);
    console.log(`✔ Created ${target} from ${example}`);
  }
}

console.log('\nSetup complete! Next step:  npm run dev');
console.log('Then open http://localhost:5173 in your browser.\n');
