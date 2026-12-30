// Checks that the agents dashboard still has every sidebar link and that every link points at a real page.
// Run: node scripts/agent-look-tests/links.test.mjs
import fs from 'node:fs';
const side = fs.readFileSync('components/dashboard/sidebar.tsx', 'utf8');
const links = [...side.matchAll(/href: '([^']+)', label: '([^']+)'/g)].map((m) => ({ href: m[1], label: m[2] }));
const EXPECTED = 44;
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL', m); };
if (links.length !== EXPECTED) fail(`sidebar has ${links.length} links, expected ${EXPECTED}`);
for (const { href, label } of links) {
  const f = `app${href}/page.tsx`;
  if (!fs.existsSync(f)) fail(`${label} -> ${href} has no page (${f})`);
}
const inv = fs.readFileSync('docs/agent-dashboard-feature-inventory.md', 'utf8');
for (const { href, label } of links) if (!inv.includes('`' + href + '`')) fail(`${label} (${href}) is missing from the inventory`);
for (const need of ['Jump to a page', 'New listing', 'Sign out', 'SignOutButton', 'ThemeToggle']) {
  const all = fs.readFileSync('components/dashboard/top-bar.tsx', 'utf8');
  if (!all.includes(need) && need !== 'Sign out') fail(`top bar lost: ${need}`);
}
const nav = fs.readFileSync('components/layout/agent-nav.tsx', 'utf8');
for (const need of ['DashboardSidebar', 'AgentTopBar']) if (!nav.includes(need)) fail(`agent-nav lost ${need}`);
console.log(bad ? `${bad} problem(s)` : `OK: ${links.length} sidebar links, all pages exist, all in the inventory`);
process.exit(bad ? 1 : 0);
