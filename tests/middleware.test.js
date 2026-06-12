/**
 * Middleware & RBAC Integration Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, getAppToken, loginAsMaster } from './helpers.js';

let cleanup, server, master;

beforeAll(async () => {
	cleanup = await setupTestEnvironment();
	await seedDatabase();
	server = await createTestServer();
	master = await loginAsMaster();
}, 30000);

afterAll(async () => {
	if (server) server.close();
	if (cleanup) await cleanup();
});

// ── Auth Headers ──

test('App token accesses Application-type endpoints', async () => {
	const res = await api('GET', '/apis/handshake', { appToken: master.appToken });
	expect(res.status).toBe(200);
});

test('User token accesses User-type endpoints', async () => {
	const res = await api('GET', '/apis/user', { userToken: master.userToken });
	expect(res.status).toBe(200);
});

test('App token cannot access User-only endpoints', async () => {
	const res = await api('GET', '/apis/user', { appToken: master.appToken });
	expect(res.body.is_error).toBe(true);
});

test('No token returns auth error', async () => {
	const res = await api('GET', '/apis/handshake');
	expect(res.body.is_error).toBe(true);
	expect(['1541', '1542']).toContain(res.body.code);
});

test('Invalid token returns error', async () => {
	const res = await api('GET', '/apis/user', { userToken: 'invalid-jwt' });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1451');
});

// ── RBAC ──

test('Consumer cannot access admin endpoints', async () => {
	const email = `cns_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken: master.appToken, body: { email, password: 'Test@123', full_name: 'Consumer' } });
	const token = reg.body.data.token.access_token;

	const res = await api('GET', '/apis/users', { userToken: token });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1450');
});

test('Consumer CAN access own profile', async () => {
	const email = `cns2_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken: master.appToken, body: { email, password: 'Test@123', full_name: 'Consumer2' } });
	const token = reg.body.data.token.access_token;

	const res = await api('GET', '/apis/user', { userToken: token });
	expect(res.status).toBe(200);
	expect(res.body.data.email).toBe(email);
});

test('Consumer cannot create applications', async () => {
	const email = `cns3_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken: master.appToken, body: { email, password: 'Test@123', full_name: 'Consumer3' } });
	const token = reg.body.data.token.access_token;

	const res = await api('POST', '/apis/applications', { userToken: token, body: { name: 'Should Fail', description: 'Fail' } });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1450');
});

// ── Error Response Format ──

test('Error responses follow the unified schema', async () => {
	const res = await api('GET', '/apis/user');
	expect(res.body).toHaveProperty('code');
	expect(res.body).toHaveProperty('http_code');
	expect(res.body).toHaveProperty('is_error');
	expect(res.body).toHaveProperty('is_technical_error');
	expect(res.body).toHaveProperty('developer_message');
	expect(res.body).toHaveProperty('user_message');
	expect(res.body.is_error).toBe(true);
});

test('Success responses follow the unified schema', async () => {
	const res = await api('GET', '/apis/handshake', { appToken: master.appToken });
	expect(res.body.code).toBe('1200');
	expect(res.body.http_code).toBe(200);
	expect(res.body.is_error).toBe(false);
	expect(res.body.data).toBeDefined();
});

test('404 returns proper code', async () => {
	const res = await api('GET', '/apis/nonexistent', { appToken: master.appToken });
	expect(res.body.code).toBe('0000');
	expect(res.body.http_code).toBe(404);
});

test('Settings endpoint returns config', async () => {
	const res = await api('GET', '/apis/settings', { appToken: master.appToken });
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBeDefined();
	expect(res.body.data.version).toBeDefined();
});

test('Version endpoint returns version', async () => {
	const res = await api('GET', '/apis/settings/version', { appToken: master.appToken });
	expect(res.status).toBe(200);
	expect(res.body.data.version).toBe('2.0.0-test');
});

// ── Upload ──

test('Upload requires user auth', async () => {
	const res = await api('POST', '/apis/uploads', { userToken: master.userToken });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1464'); // 1464 = No file provided
});

test('Upload with a real file succeeds', async () => {
	// Create a test file as a Blob
	const testContent = 'Hello, this is a test file for upload';
	const blob = new Blob([testContent], { type: 'text/plain' });
	const formData = new FormData();
	formData.append('file', blob, 'test-upload.txt');

	const res = await fetch(`${global.__TEST_BASE__}/apis/uploads`, {
		method: 'POST',
		headers: { 'x-user-access-token': master.userToken },
		body: formData,
	});
	const data = await res.json();

	expect(res.status).toBe(200);
	expect(data.is_error).toBe(false);
	expect(data.data.filename).toBeDefined();
	expect(data.data.url).toContain('/uploads/');
	expect(data.data.size).toBe(testContent.length);
	expect(data.data.mimetype).toBe('text/plain');
	expect(data.data.originalname).toBe('test-upload.txt');
});

test('Upload without auth fails', async () => {
	const res = await api('POST', '/apis/uploads');
	expect(res.body.is_error).toBe(true);
});
