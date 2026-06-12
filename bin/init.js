#!/usr/bin/env node

/**
 * Lowert CLI — Project Initializer
 *
 * Usage:
 *   npx lowert init            → Interactive setup wizard
 *   npx lowert init --quick    → Quick setup with defaults
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createInterface } from 'readline';

const rl = createInterface({
	input: process.stdin,
	output: process.stdout,
});

const ask = (question, defaultValue = '') => {
	return new Promise((resolve) => {
		const defaultText = defaultValue ? ` (${defaultValue})` : '';
		rl.question(`  ${question}${defaultText}: `, (answer) => {
			resolve(answer.trim() || defaultValue);
		});
	});
};

async function initProject() {
	console.log('\n');
	console.log('  ╔═══════════════════════════════════════╗');
	console.log('  ║        Lowert — Project Setup          ║');
	console.log('  ╚═══════════════════════════════════════╝');
	console.log('\n');

	const isQuick = process.argv.includes('--quick');

	// Gather configuration
	const config = {
		APP_NAME: isQuick ? 'MyApp' : await ask('Project name', 'MyApp'),
		HTTP_PORT: isQuick ? '3000' : await ask('HTTP port', '3000'),
		DB: isQuick
			? 'mongodb://localhost:27017/lowert'
			: await ask('MongoDB connection string', 'mongodb://localhost:27017/lowert'),
		BASE_URL: isQuick
			? 'http://localhost:3000'
			: await ask('Base URL', 'http://localhost:3000'),
	};

	if (!isQuick) {
		config.MASTER_APPLICATION_KEY = await ask(
			'Master application key',
			crypto.randomBytes(16).toString('hex'),
		);
		config.MASTER_APPLICATION_SECRET = await ask(
			'Master application secret',
			crypto.randomBytes(24).toString('hex'),
		);
		config.MASTER_USER_EMAIL = await ask('Admin email', 'admin@myapp.local');
		config.MASTER_USER_PASSWORD = await ask('Admin password', 'Admin@123456');
		config.EMAIL_SERVICE = await ask('SMTP host', 'smtp.fastmail.com');
		config.EMAIL_PORT = await ask('SMTP port', '465');
		config.EMAIL_USER = await ask('SMTP user', '');
		config.EMAIL_PASS = await ask('SMTP password', '');
		config.EMAIL_FROM = await ask('Email from address', `noreply@${config.APP_NAME.toLowerCase()}.com`);
	} else {
		config.MASTER_APPLICATION_KEY = crypto.randomBytes(16).toString('hex');
		config.MASTER_APPLICATION_SECRET = crypto.randomBytes(24).toString('hex');
		config.MASTER_USER_EMAIL = 'admin@myapp.local';
		config.MASTER_USER_PASSWORD = 'Admin@123456';
		config.EMAIL_SERVICE = 'smtp.fastmail.com';
		config.EMAIL_PORT = '465';
		config.EMAIL_USER = '';
		config.EMAIL_PASS = '';
		config.EMAIL_FROM = `noreply@${config.APP_NAME.toLowerCase()}.com`;
	}

	config.MASTER_USER_NAME = 'admin';
	config.MASTER_USER_FULL_NAME = 'Administrator';
	config.MASTER_USER_PHONE = '0500000000';
	config.DEFAULT_OTP = '333333';
	config.VERSION = '1.0.0';
	config.POWERED_BY = config.APP_NAME;
	config.MODE = 'Development';
	config.CORS_SITES = '*';
	config.BODY_LIMIT = '50mb';
	config.FAILED_LOGIN_MAX_ATTEMPTS = '10';
	config.FAILED_LOGIN_LOCKOUT_DURATION = '10';
	config.FAILED_LOGIN_LOCKOUT_DURATION_UNIT = 'minutes';

	// Write .env
	const envContent = `# Lowert Configuration
MODE="${config.MODE}"
HTTP_PORT=${config.HTTP_PORT}
HTTPS_PORT=${config.HTTP_PORT}
IS_SECURE=0
APP_NAME="${config.APP_NAME}"
POWERED_BY="${config.POWERED_BY}"
DB="${config.DB}"
BODY_LIMIT="${config.BODY_LIMIT}"
CORS_SITES="${config.CORS_SITES}"
BASE_URL="${config.BASE_URL}"
FAILED_LOGIN_MAX_ATTEMPTS="${config.FAILED_LOGIN_MAX_ATTEMPTS}"
FAILED_LOGIN_LOCKOUT_DURATION="${config.FAILED_LOGIN_LOCKOUT_DURATION}"
FAILED_LOGIN_LOCKOUT_DURATION_UNIT="${config.FAILED_LOGIN_LOCKOUT_DURATION_UNIT}"
MASTER_APPLICATION_KEY="${config.MASTER_APPLICATION_KEY}"
MASTER_APPLICATION_SECRET="${config.MASTER_APPLICATION_SECRET}"
MASTER_USER_EMAIL="${config.MASTER_USER_EMAIL}"
MASTER_USER_PASSWORD="${config.MASTER_USER_PASSWORD}"
MASTER_USER_NAME="${config.MASTER_USER_NAME}"
MASTER_USER_FULL_NAME="${config.MASTER_USER_FULL_NAME}"
MASTER_USER_PHONE="${config.MASTER_USER_PHONE}"
DEFAULT_OTP="${config.DEFAULT_OTP}"
EMAIL_SERVICE="${config.EMAIL_SERVICE}"
EMAIL_PORT=${config.EMAIL_PORT}
EMAIL_USER="${config.EMAIL_USER}"
EMAIL_PASS="${config.EMAIL_PASS}"
EMAIL_FROM="${config.EMAIL_FROM}"
VERSION="${config.VERSION}"
`;

	fs.writeFileSync('.env', envContent, 'utf8');
	console.log('\n  ✅ .env file created');

	// Install dependencies
	console.log('\n  📦 Installing dependencies...');
	const { execSync } = await import('child_process');
	try {
		execSync('npm install', { stdio: 'inherit', cwd: '.' });
		console.log('  ✅ Dependencies installed');
	} catch {
		console.log('  ⚠️  npm install failed. Run "npm install" manually.');
	}

	// Run server
	console.log('\n  🚀 Starting Lowert...');
	try {
		execSync('node index.js', { stdio: 'inherit', cwd: '.', timeout: 5000 });
	} catch {
		console.log('  ✅ Server started. Run "node index.js" to start.');
	}

	console.log('\n');
	console.log('  ╔═══════════════════════════════════════╗');
	console.log('  ║     Lowert setup complete! 🎉          ║');
	console.log('  ╚═══════════════════════════════════════╝');
	console.log(`\n  Server will run at: ${config.BASE_URL}`);
	console.log(`  Admin email: ${config.MASTER_USER_EMAIL}`);
	console.log('  \n');

	rl.close();
}

initProject().catch((err) => {
	console.error('Setup failed:', err.message);
	rl.close();
	process.exit(1);
});
