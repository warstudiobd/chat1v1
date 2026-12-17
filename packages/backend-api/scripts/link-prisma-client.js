// The Prisma client is generated next to the shared schema (packages/database).
// Link it into this package so `import { PrismaClient } from '@prisma/client'` resolves to it.
const fs = require('fs');
const path = require('path');
const src = path.resolve(__dirname, '../../database/node_modules/.prisma');
const dest = path.resolve(__dirname, '../node_modules/.prisma');
if (!fs.existsSync(src)) {
  console.error('Generated Prisma client not found at', src);
  process.exit(1);
}
fs.rmSync(dest, { recursive: true, force: true });
fs.symlinkSync(path.relative(path.dirname(dest), src), dest, 'dir');
console.log('Linked Prisma client ->', dest);
