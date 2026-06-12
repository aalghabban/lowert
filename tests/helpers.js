/**
 * Lowert Test Helpers
 *
 * Utility functions for integration tests.
 */

import express from 'express';
import http from 'http';
import auth from '../middlewares/auth/index.js';
import wrapper from '../middlewares/wrapper.js';

const __dirname = process.cwd();

// ── Create a test server ──

export async function createTestServer() {
	const app = express();

	// Body parser
	app.use(express.json());
	app.use(express.urlencoded({ extended: true }));

	// Request ID
	const { default: requestId } = await import('../middlewares/request_id.js');
	app.use(requestId);

	// Load all routers
	const routers = [
		'default.router', 'auth.router', 'users.router', 'tokens.router',
		'applications.router', 'permissions.router', 'groups.router',
		'sessions.router', 'totp.router', 'webhooks.router', 'not_found.router',
	];

	for (const routerFile of routers) {
		const router = await import(`../routers/${routerFile}`);
		app.use(router.default);
	}

	const server = http.createServer(app);

	return new Promise((resolve) => {
		server.listen(0, () => {
			const port = server.address().port;
			global.__TEST_BASE__ = `http://localhost:${port}`;
			resolve(server);
		});
	});
}

// ── Fetch helper ──

export async function api(method, path, options = {}) {
	const base = global.__TEST_BASE__ || 'http://localhost:0';
	const url = `${base}${path}`;

	const headers = { 'Content-Type': 'application/json' };

	if (options.appToken) {
		headers['x-app-access-token'] = options.appToken;
	}
	if (options.userToken) {
		headers['x-user-access-token'] = options.userToken;
	}

	const fetchOpts = { method, headers };

	if (options.body) {
		fetchOpts.body = JSON.stringify(options.body);
	}

	const res = await fetch(url, fetchOpts);
	const data = await res.json();

	return {
		status: res.status,
		body: data,
	};
}

// ── Get an application token ──

export async function getAppToken() {
	const res = await api('POST', '/apis/tokens', {
		body: {
			key: global.configuration.masters.applications.key,
			secret: global.configuration.masters.applications.secret,
		},
	});

	if (res.body.is_error) {
		throw new Error(`Failed to get app token: ${res.body.developer_message}`);
	}

	return res.body.data.access_token;
}

// ── Login as master user ──

export async function loginAsMaster() {
	const appToken = await getAppToken();

	const res = await api('POST', '/apis/auth/login', {
		appToken,
		body: {
			email: global.configuration.masters.users.email,
			password: global.configuration.masters.users.password,
		},
	});

	if (res.body.is_error) {
		throw new Error(`Login failed: ${res.body.developer_message}`);
	}

	return {
		appToken,
		userToken: res.body.data.token.access_token,
		refreshToken: res.body.data.token.refresh_token,
		user: res.body.data,
	};
}

// ── Register a test user ──

export async function registerTestUser(appToken, overrides = {}) {
	const user = {
		email: overrides.email || `test_${Date.now()}@example.com`,
		password: overrides.password || 'TestPass@123',
		full_name: overrides.full_name || 'Test User',
		phone: overrides.phone || '0500000000',
	};

	const res = await api('POST', '/apis/auth/register', {
		appToken,
		body: user,
	});

	if (res.body.is_error) {
		throw new Error(`Register failed: ${res.body.developer_message}`);
	}

	return {
		...user,
		id: res.body.data.id,
		token: res.body.data.token,
	};
}
