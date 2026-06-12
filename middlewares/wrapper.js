/**
 * Unified response wrapper.
 * Builds standardized JSON responses from res.locals.
 * Handles success (1200) and error (lookup by code) responses.
 * Color-coded console output. Appends to logs.txt.
 * @module middlewares/wrapper
 */
import getMessageByCode from '../addons/get_message_by_code.js';
import { promises as fs } from 'fs';
import path from 'path';

export default async (req, res, next) => {
	// ── Start with a success message by default ──
	// If anything sets res.locals.error, we'll override this
	let message = await getMessageByCode('1200'); // 1200 = Generic success


	// ── Attach the authenticated user/app identity to the response ──
	// This helps clients track which session made the request
	if (res.locals.authorized) {
		if (res.locals.authorized._id) {
			message.identity = res.locals.authorized.identity;
		}
	}

	// ─────────────────────────────────────────────
	// Error Handling:
	// If the service/controller threw an error, we look up
	// the appropriate message template by error code.
	// Special handling for JWT errors and validation errors.
	// ─────────────────────────────────────────────
	if (res.locals.error) {
		const errorStr = String(res.locals.error);


		if (
			errorStr.includes('invalid signature') ||
			errorStr.includes('invalid token') ||
			errorStr.includes('jwt expired') ||
			errorStr.includes('invalid exp value') ||
			errorStr.includes('jwt malformed')
		) {
			message = await getMessageByCode('1451');
		} else if (errorStr.toLowerCase().includes('validation')) {
			const match = errorStr.match(/\d{4}/);
			const errorCode = match ? match[0] : '1500';
			message = await getMessageByCode(errorCode);
		} else {
			message = await getMessageByCode(res.locals.error);
		}
	}

	if (!res.locals.error) {
		message.data = res.locals.data;
		message.stack_trace = null;
		message.path = res.locals.path || null;
	} else {
		console.error('❌ Error:', res.locals.error);
		message.data = null;
		message.stack_trace = res.locals.stack_trace || null;
	}

	// Console logging
	console.log('──────────────────────────────────────────');
	if (message.http_code >= 200 && message.http_code < 300) {
		console.log('\x1b[32m', `[Success: ${message.code}]`, '\x1b[0m');
	} else if (message.http_code >= 400 && message.http_code < 500) {
		console.log('\x1b[33m', `[Client Error: ${message.code}]`, '\x1b[0m');
	} else if (message.http_code >= 500) {
		console.log('\x1b[31m', `[Server Error: ${message.code}]`, '\x1b[0m');
	}

	console.log(` Client: ${req.ip || req.connection?.remoteAddress || 'Unknown'}`);
	if (message.identity) {
		console.log(` Identity: ${message.identity}`);
	}
	console.log(` [${new Date().toISOString()}] [${message.http_code}] ${req.method} ${req.originalUrl} - ${message.code}`);
	console.log('──────────────────────────────────────────');

	// File logging
	try {
		const logFile = path.join(process.cwd(), 'logs.txt');
		const statusLabel =
			message.http_code >= 200 && message.http_code < 300
				? `[Success: ${message.code}]`
				: message.http_code >= 400 && message.http_code < 500
					? `[Client Error: ${message.code}]`
					: message.http_code >= 500
						? `[Server Error: ${message.code}]`
						: `[Info: ${message.code}]`;

		const logEntry = [
			'──────────────────────────────────────────',
			statusLabel,
			`Timestamp: ${new Date().toISOString()}`,
			`Client: ${req.ip || req.connection?.remoteAddress || 'Unknown'}`,
			...(message.identity ? [`Identity: ${message.identity}`] : []),
			`Request: [${message.http_code}] ${req.method} ${req.originalUrl} - ${message.code}`,
			`Stack trace: ${message.stack_trace || 'null'}`,
			'──────────────────────────────────────────',
		].join('\n') + '\n';

		await fs.writeFile(logFile, logEntry, { flag: 'a' });
	} catch (e) {
		console.error('Failed to write logs.txt:', e.message || e);
	}

	res.status(message.http_code).send(message);
};
