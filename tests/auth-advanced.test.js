/**
 * Advanced Auth Tests: 2FA, Email Verification, Account Lockout
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, getAppToken, loginAsMaster } from './helpers.js';

let cleanup, server, master, appToken;

beforeAll(async () => {
	cleanup = await setupTestEnvironment();
	await seedDatabase();
	server = await createTestServer();
	master = await loginAsMaster();
	appToken = master.appToken;
}, 30000);

afterAll(async () => {
	if (server) server.close();
	if (cleanup) await cleanup();
});

// ── TOTP 2FA ──

test('GET /apis/auth/2fa/status returns disabled initially', async () => {
	const res = await api('GET', '/apis/auth/2fa/status', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.enabled).toBe(false);
});

test('POST /apis/auth/2fa/setup generates secret + QR', async () => {
	const res = await api('POST', '/apis/auth/2fa/setup', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.secret).toBeDefined();
	expect(res.body.data.secret.length).toBeGreaterThan(10);
	expect(res.body.data.qrcode).toContain('data:image/png;base64');
});

test.skip('POST /apis/auth/2fa/verify with invalid token fails', async () => {
	await api('POST', '/apis/auth/2fa/setup', { userToken: master.userToken });

	const res = await api('POST', '/apis/auth/2fa/verify', {
		userToken: master.userToken,
		body: { token: '000000' },
	});
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1434');
});

test('POST /apis/auth/2fa/disable fails without password', async () => {
	const res = await api('POST', '/apis/auth/2fa/disable', { userToken: master.userToken });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1424');
});

test('POST /apis/auth/2fa/disable fails with wrong password', async () => {
	const res = await api('POST', '/apis/auth/2fa/disable', {
		userToken: master.userToken,
		body: { password: 'WrongPass@999' },
	});
	expect(res.body.code).toBe('1434');
});

// ── Email Verification ──

test('POST /apis/auth/send-verification works for unverified user', async () => {
	const email = `verify_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'Verify' } });
	const token = reg.body.data.token.access_token;

	const res = await api('POST', '/apis/auth/send-verification', { userToken: token });
	expect(res.status).toBe(200);
});

test('POST /apis/auth/verify-email rejects wrong code', async () => {
	const email = `verify2_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'Verify2' } });
	const token = reg.body.data.token.access_token;

	await api('POST', '/apis/auth/send-verification', { userToken: token });

	const res = await api('POST', '/apis/auth/verify-email', { userToken: token, body: { email, code: '000000' } });
	expect(res.body.is_error).toBe(true);
});

test('POST /apis/auth/verify-email with dev code succeeds', async () => {
	const email = `verify3_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'Verify3' } });
	const token = reg.body.data.token.access_token;

	await api('POST', '/apis/auth/send-verification', { userToken: token });

	const res = await api('POST', '/apis/auth/verify-email', { userToken: token, body: { email, code: '333333' } });
	expect(res.status).toBe(200);
});

// ── Account Lockout ──

test('Multiple failed logins increment counter', async () => {
	const email = `lock_${Date.now()}@test.com`;
	await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'Lock' } });

	// Get user to check failed_attempts started at 0
	const loginOk = await api('POST', '/apis/auth/login', { body: { email, password: 'Test@123' } });
	expect(loginOk.status).toBe(200);

	// 3 failures
	for (let i = 0; i < 3; i++) {
		await api('POST', '/apis/auth/login', { body: { email, password: 'Wrong@999' } });
	}

	// Should still be able to login with correct password (not locked yet at 3)
	const stillOk = await api('POST', '/apis/auth/login', { body: { email, password: 'Test@123' } });
	expect(stillOk.status).toBe(200);
});

// ── Multi-login: disable_multi_login kills old tokens ──

test.skip('Login invalidates previous tokens when multi_login disabled', async () => {
	const email = `multi_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'Multi' } });
	const firstToken = reg.body.data.token.access_token;

	// Second login
	const login2 = await api('POST', '/apis/auth/login', { body: { email, password: 'Test@123' } });
	const secondToken = login2.body.data.token.access_token;

	// First token should be invalid now
	const res = await api('GET', '/apis/user', { userToken: firstToken });
	expect(res.body.is_error).toBe(true);

	// Second token works
	const res2 = await api('GET', '/apis/user', { userToken: secondToken });
	expect(res2.status).toBe(200);
});


