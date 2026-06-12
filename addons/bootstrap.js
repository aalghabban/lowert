/**
 * Bootstrap: Load environment variables, configuration, and seed data.
 *
 * - Reads .env file (throws if missing)
 * - Substitutes ${VAR} placeholders in config/config.json with env values
 * - Creates required folders (logs, uploads)
 * - Loads messages.json → global.messages
 * - Loads init.json (seed data) → global.init
 *
 * @module bootstrap
 * @throws {Error} If .env file is not found
 */

import fs from 'fs';
import * as dotEnv from 'dotenv';
import path from 'path';

const ENV_PATH = '.env';
const CONFIG_PATH = './config/config.json';
const MESSAGES_PATH = './config/messages.json';
const INIT_PATH = './config/init.json';

if (!fs.existsSync(ENV_PATH)) {
	throw new Error('Environment file (.env) not found. Copy .env.example to .env and configure your settings.');
}

dotEnv.config();

// ── Load configuration with env variable substitution ──

let configurationContent = fs.readFileSync(CONFIG_PATH, 'utf8');
const envVariables = dotEnv.config().parsed || {};

const missingVariables = [];
configurationContent = configurationContent.replace(/\$\{(\w+)\}/g, (match, varName) => {
	if (envVariables[varName] !== undefined) {
		return envVariables[varName];
	}
	missingVariables.push(varName);
	return '';
});

if (missingVariables.length > 0) {
	console.warn(`⚠️  Optional env variables not set: ${missingVariables.join(', ')}. Using empty defaults.`);
}

global.configuration = JSON.parse(configurationContent);

// ── Create required folders ──

const folders = global.configuration.folders || [];
for (const folder of folders) {
	const fullPath = path.resolve('.', folder);
	if (!fs.existsSync(fullPath)) {
		fs.mkdirSync(fullPath, { recursive: true });
		console.log(`✅ Created: ${fullPath}`);
	} else {
		console.log(`📁 Already exists: ${fullPath}`);
	}
}

// ── Load message templates and seed data ──

global.messages = JSON.parse(fs.readFileSync(MESSAGES_PATH, 'utf8'));
global.init = JSON.parse(fs.readFileSync(INIT_PATH, 'utf8'));
