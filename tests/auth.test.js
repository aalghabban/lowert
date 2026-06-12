/**
 * Auth Integration Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, getAppToken, loginAsMaster } from './helpers.js';

let cleanup, server, appToken;

// ── Test setup: initialize DB, seed data, create server ──
beforeAll(async () => {
	cleanup = await setupTestEnvironment();
	await seedDatabase();
	server = await createTestServer();
	appToken = await getAppToken();
}, 30000);

// ── Teardown: close server, stop MongoDB ──
afterAll(async () => {
	if (server) server.close();
	if (cleanup) await cleanup();
});

test('GET /apis/handshake returns OK', async () => {
	const res = await api('GET', '/apis/handshake', { appToken });
	expect(res.status).toBe(200);
	expect(res.body.code).toBe('1200');
	expect(res.body.is_error).toBe(false);
	expect(res.body.data.message).toContain('Lowert');
});

test('POST /apis/auth/register creates a new user', async () => {
	const email = `reg_${Date.now()}@test.com`;
	const res = await api('POST', '/apis/auth/register', {
		appToken, body: { email, password: 'NewUser@123', full_name: 'New User' },
	});
	expect(res.status).toBe(200);
	expect(res.body.data.email).toBe(email);
	expect(res.body.data.token.access_token).toBeDefined();
});

test('POST /apis/auth/register rejects duplicate email', async () => {
	const email = `dup_${Date.now()}@test.com`;
	await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'Dup' } });
	const res = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'Dup2' } });
	expect(res.body.code).toBe('1425');
});

test('POST /apis/auth/register rejects weak password', async () => {
	const res = await api('POST', '/apis/auth/register', { appToken, body: { email: `weak_${Date.now()}@test.com`, password: '123', full_name: 'Weak' } });
	expect(res.body.code).toBe('1462');
});

test('POST /apis/auth/login with valid credentials', async () => {
	const res = await api('POST', '/apis/auth/login', {
		body: { email: 'admin@lowert.test', password: 'Admin@123456' },
	});
	expect(res.status).toBe(200);
	expect(res.body.data.token.access_token).toBeDefined();
	expect(res.body.data.group).toBeDefined();
});

test('POST /apis/auth/login with wrong password', async () => {
	const res = await api('POST', '/apis/auth/login', { body: { email: 'admin@lowert.test', password: 'WrongPass@999' } });
	expect(res.body.code).toBe('1434');
});

test('POST /apis/auth/login with unknown email', async () => {
	const res = await api('POST', '/apis/auth/login', { body: { email: 'nonexistent@test.com', password: 'Test@123' } });
	expect(res.body.code).toBe('1432');
});

test('POST /apis/auth/otp generates OTP', async () => {
	const res = await api('POST', '/apis/auth/otp', { appToken, body: { email: 'admin@lowert.test' } });
	expect(res.status).toBe(200);
	expect(res.body.data.email).toBe('admin@lowert.test');
});

test('POST /apis/auth/otp auto-registers unknown email', async () => {
	const email = `otp_${Date.now()}@test.com`;
	const res = await api('POST', '/apis/auth/otp', { appToken, body: { email } });
	expect(res.status).toBe(200);
});

test('POST /apis/auth/otp/verify with dev code', async () => {
	const email = `otpv_${Date.now()}@test.com`;
	await api('POST', '/apis/auth/otp', { appToken, body: { email } });
	const res = await api('POST', '/apis/auth/otp/verify', { appToken, body: { email, code: '333333' } });
	expect(res.status).toBe(200);
	expect(res.body.data.token.access_token).toBeDefined();
});

test('POST /apis/auth/otp/verify with wrong code', async () => {
	const email = `otpf_${Date.now()}@test.com`;
	await api('POST', '/apis/auth/otp', { appToken, body: { email } });
	const res = await api('POST', '/apis/auth/otp/verify', { appToken, body: { email, code: '000000' } });
	expect(res.body.code).toBe('1434');
});

test('POST /apis/auth/forgot-password always succeeds', async () => {
	const res = await api('POST', '/apis/auth/forgot-password', { appToken, body: { email: 'anyone@test.com' } });
	expect(res.status).toBe(200);
	expect(res.body.data.message).toBeDefined();
});

test('POST /apis/auth/reset-password with dev code', async () => {
	const email = `rst_${Date.now()}@test.com`;
	await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'OldPass@123', full_name: 'Reset' } });
	await api('POST', '/apis/auth/forgot-password', { appToken, body: { email } });
	const res = await api('POST', '/apis/auth/reset-password', { appToken, body: { email, code: '333333', new_password: 'NewPass@456' } });
	expect(res.status).toBe(200);

	const loginRes = await api('POST', '/apis/auth/login', { body: { email, password: 'NewPass@456' } });
	expect(loginRes.status).toBe(200);
});

test('POST /apis/auth/logout invalidates token', async () => {
	const session = await loginAsMaster();
	const res = await api('POST', '/apis/auth/logout', { userToken: session.userToken });
	expect(res.status).toBe(200);

	const profileRes = await api('GET', '/apis/user', { userToken: session.userToken });
	expect(profileRes.body.is_error).toBe(true);
});

test('POST /apis/tokens with valid key/secret', async () => {
	const res = await api('POST', '/apis/tokens', {
		body: { key: 'test-master-key-0000000000000000', secret: 'test-master-secret-00000000000000000000' },
	});
	expect(res.status).toBe(200);
	expect(res.body.data.access_token).toBeDefined();
});

test('POST /apis/tokens with invalid secret', async () => {
	const res = await api('POST', '/apis/tokens', { body: { key: 'test-master-key-0000000000000000', secret: 'wrong-secret' } });
	expect(res.body.code).toBe('1423');
});
