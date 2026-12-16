const fs = require('fs');
const path = require('path');
const lucide = require('lucide-react');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const re = /import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/g;
let bad = 0;

for (const file of walk('src').filter((f) => /\.(tsx|ts)$/.test(f))) {
  const text = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = re.exec(text))) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0];
      if (name && !(name in lucide)) {
        console.log(`${file}: "${name}" does not exist`);
        bad++;
      }
    }
  }
}
console.log(bad ? `\n${bad} wrong icon(s) found` : 'All icons OK');