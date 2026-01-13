const fs = require('fs-extra');
const path = require('path');

async function build() {
  console.log('🔨 Building create-crud-prisma...');
  
  // Bersihkan dist folder
  await fs.remove('dist');
  await fs.ensureDir('dist');
  
  // Copy src/index.js ke dist/index.js
  await fs.copy('src/index.js', 'dist/index.js');
  
  // Copy utils, config, commands, templates folders
  if (await fs.pathExists('src/utils')) {
    await fs.copy('src/utils', 'dist/utils');
  }
  if (await fs.pathExists('src/config')) {
    await fs.copy('src/config', 'dist/config');
  }
  if (await fs.pathExists('src/commands')) {
    await fs.copy('src/commands', 'dist/commands');
  }
  if (await fs.pathExists('src/templates')) {
    await fs.copy('src/templates', 'dist/templates');
  }
  
  // Tambahkan shebang jika belum ada
  const content = await fs.readFile('dist/index.js', 'utf8');
  if (!content.startsWith('#!/usr/bin/env node')) {
    await fs.writeFile('dist/index.js', '#!/usr/bin/env node\n\n' + content);
  }
  
  // Set executable permission (Linux/Mac)
  if (process.platform !== 'win32') {
    await fs.chmod('dist/index.js', '755');
  }
  
  console.log('✅ Build completed successfully!');
}

build().catch(err => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});