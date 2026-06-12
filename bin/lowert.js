#!/usr/bin/env node

/**
 * Lowert CLI — Administration Tool
 *
 * Usage:
 *   lowert [command] [options]
 *
 * Commands:
 *   init                  Setup a new Lowert project
 *   status                Check server health
 *   user:list             List all users
 *   user:get <id>         Get user details
 *   user:create           Create a new user (interactive)
 *   user:update <id>      Update a user
 *   user:delete <id>      Delete a user
 *   app:list              List all applications
 *   app:get <id>          Get application details
 *   app:create            Create a new application
 *   app:regenerate <id>   Regenerate application credentials
 *   app:toggle <id>       Toggle application active/inactive
 *   app:delete <id>       Delete an application
 *   group:list            List all groups
 *   group:create          Create a new group
 *   perm:list             List all permissions
 *   perm:get <id>         Get permission details
 *   perm:create           Create a new permission
 *   token <key> <secret>  Get an access token
 *   version               Show Lowert version
 */

import fs from 'fs';
import path from 'path';
import { createInterface } from 'readline';

// ── Helpers ──

const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = (q, def = '') => new Promise(r => {
	const dflt = def ? ` (${def})` : '';
	rl.question(`  ${q}${dflt}: `, a => r(a.trim() || def));
});

const color = {
	green: s => `\x1b[32m${s}\x1b[0m`,
	red: s => `\x1b[31m${s}\x1b[0m`,
	yellow: s => `\x1b[33m${s}\x1b[0m`,
	cyan: s => `\x1b[36m${s}\x1b[0m`,
	bold: s => `\x1b[1m${s}\x1b[0m`,
};
const CHECK = '\u2714';
const INFO = '\u2139';
const WARN = '\u26a0';
const ERR = '\u2718';
const DASH = '\u2500';

const log = {
    ok: (msg, data) => {
        const s = data ? ': ' + JSON.stringify(data) : '';
        console.log('  ' + color.green(CHECK) + ' ' + msg + s);
    },
    info: msg => console.log('  ' + color.cyan(INFO) + ' ' + msg),
    warn: msg => console.log('  ' + color.yellow(WARN) + ' ' + msg),
    err: msg => console.log('  ' + color.red(ERR) + ' ' + msg),
    header: msg => console.log('\n  ' + color.bold(msg)),
    divider: () => console.log('  ' + DASH.repeat(50)),
    raw: msg => console.log(msg),
};

// ── API Client ──

class ApiClient {
	constructor(baseUrl) {
        this.baseUrl = (baseUrl || 'http://localhost:3000').replace(/\/+$/, '');
        this.appToken = null;
        this.userToken = null;
    }

	async loadEnv() {
		if (!fs.existsSync('.env')) {
			log.err('.env not found. Run "lowert init" first.');
			process.exit(1);
		}

		const envContent = fs.readFileSync('.env', 'utf8');
		const env = {};
		for (const line of envContent.split('\n')) {
			const match = line.match(/^\s*(\w+)\s*=\s*["']?(.*?)["']?\s*$/);
			if (match) env[match[1]] = match[2];
		}

		this.baseUrl = env.BASE_URL || 'http://localhost:3000';
		this.masterKey = env.MASTER_APPLICATION_KEY;
		this.masterSecret = env.MASTER_APPLICATION_SECRET || '';

		if (!this.masterKey || !this.masterSecret || this.masterSecret.startsWith('***')) {
			log.err('MASTER_APPLICATION_KEY and MASTER_APPLICATION_SECRET must be set in .env');
			process.exit(1);
		}
	}

	async getAppToken() {
		if (this.appToken) return this.appToken;
		try {
			const res = await this._fetch('POST', '/apis/tokens', {
				key: this.masterKey,
				secret: this.masterSecret
			});
			this.appToken = res.data.access_token;
			return this.appToken;
		} catch (e) {
			log.err(`Failed to get app token: ${e.message}`);
			log.info('Make sure the server is running on ' + this.baseUrl);
			process.exit(1);
		}
	}

	async getUserToken(email, password) {
		try {
			const res = await this._fetch('POST', '/apis/auth/login', { email, password });
			this.userToken = res.data.token.access_token;
			return this.userToken;
		} catch (e) {
			throw new Error(e.message);
		}
	}

	async _fetch(method, path, body = null) {
		const url = `${this.baseUrl}${path}`;
		const headers = { 'Content-Type': 'application/json' };
		if (this.appToken) headers['x-app-access-token'] = this.appToken;
		if (this.userToken) headers['x-user-access-token'] = this.userToken;

		const opts = { method, headers };
		if (body) opts.body = JSON.stringify(body);

		const res = await fetch(url, opts);
		const data = await res.json();

		if (data.is_error) {
			const msg = data.user_message?.[0]?.message || data.developer_message || 'Unknown error';
			throw new Error(`[${data.code}] ${msg}`);
		}

		return data;
	}

	async api(method, path, body = null) {
		await this.getAppToken();
		return this._fetch(method, path, body);
	}

	async apiUser(method, path, body = null) {
		return this._fetch(method, path, body);
	}
}

// ── Table Renderer ──

function renderTable(headers, rows) {
	if (rows.length === 0) {
		log.info('No records found.');
		return;
	}

	const colWidths = headers.map((h, i) => {
		const maxData = Math.max(...rows.map(r => String(r[i] || '').length));
		return Math.max(h.length, maxData) + 2;
	});

	const line = h => '  ' + h.map((c, i) => c.padEnd(colWidths[i])).join('│');
	const separator = '  ' + colWidths.map(w => '─'.repeat(w)).join('┼');

	console.log(line(headers));
	console.log(separator);
	for (const row of rows) console.log(line(row));
}

// ── Commands ──

async function cmdInit() {
	const { default: init } = await import('./init.js');
}

// ── Status ──

async function cmdStatus(client) {
	log.header('Lowert Server Status');
	log.divider();

	try {
		const res = await client.api('GET', '/apis/handshake');
		log.ok('Server', `${client.baseUrl}`);
		log.ok('Status', res.data.message);
		log.ok('Version', res.data.version);
		log.ok('Powered by', res.data.powered_by);

		log.divider();

		const settings = await client.api('GET', '/apis/settings');
		log.ok('Mode', settings.data.mode);
		log.ok('App', settings.data.name);

		log.divider();

		// Get counts
		const [users, apps, groups, perms] = await Promise.all([
			client.api('GET', '/apis/users').catch(() => ({ data: [] })),
			client.api('GET', '/apis/applications').catch(() => ({ data: [] })),
			client.api('GET', '/apis/groups').catch(() => ({ data: [] })),
			client.api('GET', '/apis/permissions').catch(() => ({ data: [] })),
		]);

		renderTable(
			['Resource', 'Count'],
			[
				['Users', String(users.data?.length || 0)],
				['Applications', String(apps.data?.length || 0)],
				['Groups', String(groups.data?.length || 0)],
				['Permissions', String(perms.data?.length || 0)],
			]
		);

	} catch (e) {
		log.err(`Failed to connect: ${e.message}`);
		log.info(`Tried: ${client.baseUrl}`);
		log.info('Make sure the server is running.');
	}
}

// ── Users ──

async function cmdUserList(client) {
	log.header('Users');
	log.divider();
	const res = await client.api('GET', '/apis/users');
	const users = res.data || [];
	renderTable(
		['ID', 'Email', 'Name', 'Phone', 'Active', 'Verified'],
		users.map(u => [
			String(u._id || u.id || '').substring(0, 10) + '…',
			u.email || '',
			u.full_name || '',
			u.phone || '',
			u.is_active ? color.green('✓') : color.red('✗'),
			u.is_email_verified ? color.green('✓') : color.yellow('—'),
		])
	);
	log.info(`${users.length} user(s)`);
}

async function cmdUserGet(client, id) {
	log.header('User Details');
	log.divider();
	const res = await client.api('GET', `/apis/users/${id}`);
	const u = res.data;
	const fields = [
		['ID', u.id || u._id],
		['Email', u.email],
		['Name', u.full_name],
		['Phone', u.phone],
		['Verified', u.is_email_verified ? 'Yes' : 'No'],
		['Active', u.is_active ? 'Yes' : 'No'],
		['About', u.about || '—'],
		['Last Login', u.last_login || 'Never'],
		['Created', u.created_at],
	];
	renderTable(['Field', 'Value'], fields);
}

async function cmdUserCreate(client) {
	log.header('Create User');
	log.divider();
	const email = await ask('Email');
	if (!email) { log.err('Email is required'); return; }
	const password = await ask('Password', 'User@123456');
	const full_name = await ask('Full name');
	const phone = await ask('Phone', '');
	const group_key = await ask('Group key', 'consumers');

	const res = await client.api('POST', '/apis/users', {
		email, password, full_name, phone, group_key
	});
	log.ok('User created', `${res.data.email} (${res.data.id})`);
}

async function cmdUserUpdate(client, id) {
	log.header('Update User');
	log.divider();
	log.info('Leave blank to keep current value');
	const full_name = await ask('Full name');
	const phone = await ask('Phone');
	const is_active = await ask('Active (true/false)');
	const group_key = await ask('Group key');

	const updates = {};
	if (full_name) updates.full_name = full_name;
	if (phone) updates.phone = phone;
	if (is_active === 'true' || is_active === 'false') updates.is_active = is_active === 'true';
	if (group_key) updates.group_key = group_key;

	if (Object.keys(updates).length === 0) {
		log.warn('No changes specified');
		return;
	}

	const res = await client.api('PUT', `/apis/users/${id}`, updates);
	log.ok('User updated', res.data.email);
}

async function cmdUserSearch(client, query) {
	log.header('Search Users');
	log.divider();
	try {
		const res = await fetch(client.baseUrl + '/apis/users/search?q=' + encodeURIComponent(query), {
			headers: { 'x-app-access-token': await client.getAppToken(), 'x-user-access-token': client.userToken || '' }
		});
		const data = await res.json();
		const users = data.data || [];
		if (users.length === 0) { log.info('No results found.'); return; }
		renderTable(
			['ID', 'Email', 'Name', 'Phone', 'Active'],
			users.map(u => [
				String(u._id || u.id || '').substring(0, 10) + '…',
				u.email || '',
				u.full_name || '',
				u.phone || '',
				u.is_active ? '✔' : '✘',
			])
		);
		log.info(users.length + ' result(s)');
	} catch (e) {
		log.err('Search failed: ' + e.message);
	}
}

async function cmdUserDelete(client, id) {
	log.header('Delete User');
	log.divider();
	const confirm = await ask(`Are you sure you want to delete user "${id}"? (yes/no)`);
	if (confirm !== 'yes') { log.warn('Cancelled'); return; }
	await client.api('DELETE', `/apis/users/${id}`);
	log.ok('User deleted', id);
}

// ── Applications ──

async function cmdAppList(client) {
	log.header('Applications');
	log.divider();
	const res = await client.api('GET', '/apis/applications');
	const apps = res.data || [];
	renderTable(
		['ID', 'Name', 'Key', 'Description', 'Active'],
		apps.map(a => [
			String(a._id || a.id || '').substring(0, 10) + '…',
			a.name || '',
			a.credentials?.[0]?.key?.substring(0, 16) + '…' || '',
			(a.description || '').substring(0, 30),
			a.is_active ? color.green('✓') : color.red('✗'),
		])
	);
	log.info(`${apps.length} application(s)`);
}

async function cmdAppGet(client, id) {
	log.header('Application Details');
	log.divider();
	const res = await client.api('GET', `/apis/applications/${id}`);
	const a = res.data;
	log.ok('Name', a.name);
	log.ok('Description', a.description);
	log.ok('Active', a.is_active ? 'Yes' : 'No');
	log.ok('Group', a.group?.name || a.group);
	log.divider();
	log.header('Credentials');
	for (const cred of a.credentials || []) {
		log.ok('Key', cred.key);
		log.ok('Secret', '•••••••• (hidden)');
		log.ok('Active', cred.is_active ? 'Yes' : 'No');
		log.divider();
	}
}

async function cmdAppCreate(client) {
	log.header('Create Application');
	log.divider();
	const name = await ask('Name');
	if (!name) { log.err('Name is required'); return; }
	const description = await ask('Description', '');
	const group_key = await ask('Group key', 'developers');

	const res = await client.api('POST', '/apis/applications', { name, description, group_key });
	const app = res.data;
	log.ok('Application created', app.name);
	log.ok('Key', app.credentials?.[0]?.key || 'auto-generated');
	log.ok('Secret', app.credentials?.[0]?.secret || 'auto-generated');
	log.warn('Save the secret — it will not be shown again!');
}

async function cmdAppRegenerate(client, id) {
	log.header('Regenerate Credentials');
	log.divider();
	const confirm = await ask(`Regenerate credentials for application "${id}"? (yes/no)`);
	if (confirm !== 'yes') { log.warn('Cancelled'); return; }
	const res = await client.api('POST', `/apis/applications/${id}/regenerate`);
	log.ok('New Key', res.data.credentials?.key);
	log.ok('New Secret', res.data.credentials?.secret);
	log.warn('Save the new secret — it will not be shown again!');
}

async function cmdAppToggle(client, id) {
	const res = await client.api('PATCH', `/apis/applications/${id}/status`);
	log.ok(res.data.message);
}

async function cmdAppDelete(client, id) {
	log.header('Delete Application');
	log.divider();
	const confirm = await ask(`Are you sure you want to delete application "${id}"? (yes/no)`);
	if (confirm !== 'yes') { log.warn('Cancelled'); return; }
	await client.api('DELETE', `/apis/applications/${id}`);
	log.ok('Application deleted', id);
}

// ── Groups ──

async function cmdGroupList(client) {
	log.header('Groups');
	log.divider();
	const res = await client.api('GET', '/apis/groups');
	const groups = res.data || [];
	renderTable(
		['ID', 'Name', 'Key', 'Permissions', 'Active', 'Listed'],
		groups.map(g => [
			String(g._id || g.id || '').substring(0, 10) + '…',
			g.name || '',
			g.key || '',
			String(g.permissions?.length || 0),
			g.is_active ? color.green('✓') : color.red('✗'),
			g.is_listed ? color.green('✓') : '—',
		])
	);
}

async function cmdGroupCreate(client) {
	log.header('Create Group');
	log.divider();
	const name = await ask('Name');
	if (!name) { log.err('Name is required'); return; }
	const key = await ask('Key');
	if (!key) { log.err('Key is required'); return; }
	const description = await ask('Description', '');
	const permissionsStr = await ask('Permission keys (comma-separated)', '');
	const permissions = permissionsStr ? permissionsStr.split(',').map(s => s.trim()).filter(Boolean) : [];

	await client.api('POST', '/apis/groups', { name, key, description, permissions });
	log.ok('Group created', name);
}

// ── Permissions ──

async function cmdPermList(client) {
	log.header('Permissions');
	log.divider();
	const res = await client.api('GET', '/apis/permissions');
	const perms = res.data || [];
	renderTable(
		['ID', 'Method', 'Path', 'Name', 'Key', 'Types'],
		perms.map(p => [
			String(p._id || p.id || '').substring(0, 8) + '…',
			p.method || '',
			(p.path || '').substring(0, 30),
			(p.name || '').substring(0, 20),
			(p.key || '').substring(0, 25),
			(p.type || []).join(', '),
		])
	);
	log.info(`${perms.length} permission(s)`);
}

async function cmdPermGet(client, id) {
	const res = await client.api('GET', `/apis/permissions/${id}`);
	const p = res.data;
	log.header('Permission Details');
	log.divider();
	renderTable(
		['Field', 'Value'],
		[
			['ID', p._id || p.id],
			['Name', p.name],
			['Key', p.key],
			['Path', p.path],
			['Method', p.method],
			['Types', (p.type || []).join(', ')],
			['Active', p.is_active ? 'Yes' : 'No'],
		]
	);
}

async function cmdPermCreate(client) {
	log.header('Create Permission');
	log.divider();
	const name = await ask('Name');
	if (!name) { log.err('Name is required'); return; }
	const key = await ask('Key');
	if (!key) { log.err('Key is required'); return; }
	const path = await ask('Path');
	if (!path) { log.err('Path is required'); return; }
	const method = await ask('Method (GET/POST/PUT/DELETE/PATCH)', 'GET');
	const type = await ask('Type (Users/Applications)', 'Users');
	const description = await ask('Description', '');

	const res = await client.api('POST', '/apis/permissions', {
		name, key, path, method: method.toUpperCase(),
		type: type.split(',').map(s => s.trim()),
		description
	});
	log.ok('Permission created', res.data.key);
}

// ── Token ──

async function cmdToken(client, key, secret) {
	try {
		const res = await fetch(`${client.baseUrl}/apis/tokens`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ key, secret }),
		});
		const data = await res.json();
		if (data.is_error) {
			log.err(data.developer_message || 'Authentication failed');
			return;
		}
		log.header('Access Token');
		log.divider();
		log.raw(`  ${data.data.access_token}`);
		log.divider();
		log.ok('Expires in', `${data.data.max_age_access_token}s`);
	} catch (e) {
		log.err(`Failed: ${e.message}`);
	}
}

// ── Version ──

function cmdVersion() {
	let version = '2.0.0';
	try {
		const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
		version = pkg.version || version;
	} catch {}
	log.raw(`\n  Lowert v${version}\n`);
}

// ── Main ──

async function main() {
	const args = process.argv.slice(2);
	const command = args[0];
	const subargs = args.slice(1);

	const client = new ApiClient();
	if (!command || command === 'help' || command === '--help') {
		log.raw(`
  ${color.bold('Lowert CLI — Administration Tool')}

  ${color.cyan('Usage:')}
    lowert <command> [options]

  ${color.cyan('Setup:')}
    init                        Initialize a new Lowert project

  ${color.cyan('System:')}
    status                      Check server health and stats
    version                     Show Lowert version
    token <key> <secret>        Get an access token

  ${color.cyan('Users:')}
    user:list                   List all users
    user:get <id>               Get user details
    user:create                 Create a new user
    user:update <id>            Update a user
    user:delete <id>            Delete a user
    user:search <query>         Search users by email/name/phone

  ${color.cyan('Applications:')}
    app:list                    List all applications
    app:get <id>                Get application details
    app:create                  Create a new application
    app:regenerate <id>         Regenerate API credentials
    app:toggle <id>             Toggle active/inactive
    app:delete <id>             Delete an application

  ${color.cyan('Groups:')}
    group:list                  List all groups
    group:create                Create a new group

  ${color.cyan('Permissions:')}
    perm:list                   List all permissions
    perm:get <id>               Get permission details
    perm:create                 Create a new permission
`);
		return;
	}

	// Commands that don't need server
	if (command === 'version') { cmdVersion(); return; }
	if (command === 'init') { await cmdInit(); return; }

	// Commands that need server
	await client.loadEnv();

	switch (command) {
		case 'status':
			await cmdStatus(client);
			break;

		// Users
		case 'user:list':
			await cmdUserList(client);
			break;
		case 'user:get':
			if (!subargs[0]) { log.err('Usage: lowert user:get <id>'); break; }
			await cmdUserGet(client, subargs[0]);
			break;
		case 'user:create':
			await cmdUserCreate(client);
			break;
		case 'user:update':
			if (!subargs[0]) { log.err('Usage: lowert user:update <id>'); break; }
			await cmdUserUpdate(client, subargs[0]);
			break;
		case 'user:delete':
			if (!subargs[0]) { log.err('Usage: lowert user:delete <id>'); break; }
			await cmdUserDelete(client, subargs[0]);
			break;
		case 'user:search':
			if (!subargs[0]) { log.err('Usage: lowert user:search <query>'); break; }
			await cmdUserSearch(client, subargs.join(' '));
			break;

		// Applications
		case 'app:list':
			await cmdAppList(client);
			break;
		case 'app:get':
			if (!subargs[0]) { log.err('Usage: lowert app:get <id>'); break; }
			await cmdAppGet(client, subargs[0]);
			break;
		case 'app:create':
			await cmdAppCreate(client);
			break;
		case 'app:regenerate':
			if (!subargs[0]) { log.err('Usage: lowert app:regenerate <id>'); break; }
			await cmdAppRegenerate(client, subargs[0]);
			break;
		case 'app:toggle':
			if (!subargs[0]) { log.err('Usage: lowert app:toggle <id>'); break; }
			await cmdAppToggle(client, subargs[0]);
			break;
		case 'app:delete':
			if (!subargs[0]) { log.err('Usage: lowert app:delete <id>'); break; }
			await cmdAppDelete(client, subargs[0]);
			break;

		// Groups
		case 'group:list':
			await cmdGroupList(client);
			break;
		case 'group:create':
			await cmdGroupCreate(client);
			break;

		// Permissions
		case 'perm:list':
			await cmdPermList(client);
			break;
		case 'perm:get':
			if (!subargs[0]) { log.err('Usage: lowert perm:get <id>'); break; }
			await cmdPermGet(client, subargs[0]);
			break;
		case 'perm:create':
			await cmdPermCreate(client);
			break;

		// Token
		case 'token':
			if (!subargs[0] || !subargs[1]) { log.err('Usage: lowert token <key> <secret>'); break; }
			await cmdToken(client, subargs[0], subargs[1]);
			break;

		default:
			log.err(`Unknown command: ${command}`);
			log.info('Run "lowert help" for available commands');
	}

	rl.close();
}

main().catch(e => {
	log.err(e.message);
	process.exit(1);
});
