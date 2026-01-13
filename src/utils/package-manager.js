/**
 * Package manager utilities
 * Handles detection and installation of npm packages
 */

const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');
const log = require('./logger');

/**
 * Detect which package manager is being used in the project
 * @returns {string} 'npm', 'yarn', or 'pnpm'
 */
function detectPackageManager() {
  try {
    // Check for lock files
    if (fs.existsSync(path.join(process.cwd(), 'pnpm-lock.yaml'))) {
      return 'pnpm';
    }
    if (fs.existsSync(path.join(process.cwd(), 'yarn.lock'))) {
      return 'yarn';
    }
    if (fs.existsSync(path.join(process.cwd(), 'package-lock.json'))) {
      return 'npm';
    }
    
    // Default to npm if no lock file found
    return 'npm';
  } catch (error) {
    return 'npm';
  }
}

/**
 * Check and install missing dependencies
 * @param {string[]} packages - Array of package names to install
 * @param {Object} options - Options for installation
 * @param {boolean} options.dev - Install as dev dependencies
 * @returns {Promise<boolean>} Success status
 */
async function checkAndInstallDependencies(packages, options = {}) {
  const isDev = options.dev || false;
  const packageManager = detectPackageManager();
  
  try {
    // Check if package.json exists
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    if (!await fs.pathExists(packageJsonPath)) {
      log.error('❌ package.json not found. Please run this command in a Node.js project.');
      return false;
    }

    const packageJson = await fs.readJson(packageJsonPath);
    const installedDeps = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
    };

    // Filter packages that are not installed
    const missingPackages = packages.filter((pkg) => !installedDeps[pkg]);

    if (missingPackages.length === 0) {
      log.success('✅ All required packages are already installed');
      return true;
    }

    log.warning(`\n📦 Missing packages: ${missingPackages.join(', ')}`);
    log.info(`🔧 Installing with ${packageManager}...\n`);

    // Build install command based on package manager
    let installCmd;
    if (packageManager === 'npm') {
      installCmd = `npm install ${isDev ? '--save-dev' : ''} ${missingPackages.join(' ')}`;
    } else if (packageManager === 'yarn') {
      installCmd = `yarn add ${isDev ? '--dev' : ''} ${missingPackages.join(' ')}`;
    } else if (packageManager === 'pnpm') {
      installCmd = `pnpm add ${isDev ? '-D' : ''} ${missingPackages.join(' ')}`;
    }

    // Execute install command
    execSync(installCmd, { stdio: 'inherit', cwd: process.cwd() });

    log.success('\n✅ Dependencies installed successfully!');
    return true;
  } catch (error) {
    log.error('❌ Error installing dependencies:', error.message);
    return false;
  }
}

module.exports = {
  detectPackageManager,
  checkAndInstallDependencies,
};
