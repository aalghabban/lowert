/**
 * Lowert Test Setup
 *
 * Provides setup/teardown helpers for integration tests.
 * Each test file should call `setupTestEnvironment()` in beforeAll
 * and `teardownTestEnvironment()` in afterAll.
 */

import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'fs';
import path from 'path';

let mongod;

/**
 * Initialize the test environment:
 * - Starts an in-memory MongoDB
 * - Writes a temporary .env with test config
 * - Bootstraps global configuration
 */
export async function setupTestEnvironment() {
	// Start in-memory MongoDB
	mongod = await MongoMemoryServer.create({
		instance: { dbName: 'lowert_test' },
	});
	const uri = mongod.getUri();

	// Write temporary .env
	const testEnv = [
		'MODE="Test"',
		'HTTP_PORT=0',
		'HTTPS_PORT=0',
		'IS_SECURE=0',
		'APP_NAME="Lowert Test"',
		'POWERED_BY="Lowert Test"',
		`DB="${uri}"`,
		'BODY_LIMIT="50mb"',
		'CORS_SITES="*"',
		'BASE_URL="http://localhost:0"',
		'FAILED_LOGIN_MAX_ATTEMPTS="10"',
		'FAILED_LOGIN_LOCKOUT_DURATION="10"',
		'FAILED_LOGIN_LOCKOUT_DURATION_UNIT="minutes"',
		'CERT_PUBLIC=""',
		'CERT_PRIVATE=""',
		'MASTER_APPLICATION_KEY="test-master-key-0000000000000000"',
		'MASTER_APPLICATION_SECRET="test-master-secret-00000000000000000000"',
		'MASTER_USER_EMAIL="admin@lowert.test"',
		'MASTER_USER_PASSWORD="Admin@123456"',
		'MASTER_USER_NAME="admin"',
		'MASTER_USER_FULL_NAME="Test Administrator"',
		'MASTER_USER_PHONE="0500000000"',
		'DEFAULT_OTP="333333"',
		'EMAIL_SERVICE="smtp.test.com"',
		'EMAIL_PORT=465',
		'EMAIL_USER="test@lowert.test"',
		'EMAIL_PASS="test-pass"',
		'EMAIL_FROM="noreply@lowert.test"',
		'VERSION="2.0.0-test"',
	].join('\n');

	const envPath = path.join(process.cwd(), '.env');

	// Backup existing .env
	const oldEnv = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : null;

	fs.writeFileSync(envPath, testEnv, 'utf8');

	// Bootstrap global configuration
	await import('../addons/bootstrap.js');

	// Return cleanup function
	return async () => {
		if (oldEnv !== null) {
			fs.writeFileSync(envPath, oldEnv, 'utf8');
		} else {
			fs.unlinkSync(envPath);
		}
		if (mongod) {
			await mongod.stop();
			mongod = null;
		}

		// Clean logs
		const logDir = path.join(process.cwd(), 'logs');
		if (fs.existsSync(logDir)) {
			fs.rmSync(logDir, { recursive: true, force: true });
		}
	};
}

/**
 * Seed the database with default data
 */
export async function seedDatabase() {
	// Connect to the in-memory MongoDB
	const { default: connect } = await import('../addons/connect.js');
	await connect();

	// Seed default data
	const { default: initPermissions } = await import('../controllers/permissions/init.js');
	const { default: initGroups } = await import('../controllers/groups/init.js');
	const { default: initApplications } = await import('../controllers/applications/init.js');
	const { default: initUsers } = await import('../controllers/users/init.js');
	const { default: initMessages } = await import('../controllers/messages/init.js');

	await initPermissions();
	await initGroups();
	await initApplications();
	await initUsers();
	await initMessages();
}
