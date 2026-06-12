/**
 * Web Server: Create and configure the Express application.
 *
 * - Helmet security headers
 * - Rate limiting (general + auth)
 * - CORS, JSON parsing, cookie parsing
 * - Request ID, audit logging
 * - Router auto-loading
 * - Graceful shutdown
 *
 * @returns {Promise<import('express').Application>}
 */

import bodyParser from 'body-parser';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import http from 'http';
import https from 'https';
import audit from 'express-requests-logger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';
import { v4 } from 'uuid';
import mongoose from 'mongoose';

import * as logger from '../middlewares/logger.js';
import requestId from '../middlewares/request_id.js';
import notFoundRouter from '../routers/not_found.router.js';
import getMessageByCode from './get_message_by_code.js';
import { defaultLimiter } from './rate_limiter.js';

export default async () => {
	console.log('🚀 Starting web server...');

	// ─────────────────────────────────────────────
	// The Express middleware pipeline is built in this order:
	// 1. Helmet (security headers)
	// 2. Compression (gzip)
	// 3. CORS (cross-origin)
	// 4. Rate Limiter (throttle abuse)
	// 5. Cookie Parser
	// 6. Body Parser (JSON + URL-encoded)
	// 7. Request ID (UUID tracking)
	// 8. Audit Logger (YAML per-request)
	// 9. Router Matching
	// 10. Auth Chain (authenticate → authorize → audit)
	// 11. Controller Logic
	// 12. Wrapper (unified JSON response)
	// ─────────────────────────────────────────────


	// ── Log Cleanup ──
	try {
		const { startLogCleanup } = await import('./log_cleanup.js');
		startLogCleanup();
	} catch { /* ignore */ }

	// ── Token Cleanup ──
	try {
		const { startTokenCleanup } = await import('./token_cleanup.js');
		await startTokenCleanup();
	} catch { /* ignore */ }

	const app = express();

	const httpPort =
		global.configuration.secure === '1'
			? global.configuration.https_port
			: global.configuration.http_port;

	// ── Security ──
	app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
	app.use(compression());
	const corsOptions = {
	origin: global.configuration.cors_sites === '*' ? '*' : (global.configuration.cors_sites || '').split(',').map(s => s.trim()),
	credentials: true,
	methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
	allowedHeaders: ['Content-Type', 'Authorization', 'x-app-access-token', 'x-user-access-token'],
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

	// ── Rate Limiting ──
	app.use(defaultLimiter);

	// ── Body Parsing ──
	app.use(cookieParser());
	app.use(bodyParser.json({ limit: global.configuration.body_limit }));
	app.use(requestId);
	app.use(bodyParser.urlencoded({
		limit: global.configuration.body_limit,
		extended: true,
		parameterLimit: 50000,
	}));

	// ── Static Files ──
	const publicFolders = global.configuration.public_folders || [];
	for (const folderPath of publicFolders) {
		if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath, { recursive: true });
		app.use('/', express.static(folderPath));
	}

	// ── Audit / Request Logging ──
	app.use(audit({
		logger,
		excludeURLs: global.configuration.audit?.exclude_urls || [],
		request: {
			maskBody: global.configuration.audit?.mask_body || [],
			excludeBody: global.configuration.audit?.exclude_body || [],
			maskHeaders: global.configuration.audit?.mask_headers || [],
		},
		response: { maskBody: global.configuration.audit?.mask_body || [] },
		shouldSkipAuditFunc: () => false,
	}));

	// ── Route Loading ──
	const routerFiles = fs.readdirSync('./routers');
	for (const file of routerFiles) {
		if (file.endsWith('.js') && file !== 'not_found.router.js') {
			const router = await import(`../routers/${file}`);
			app.use(router.default);
		}
	}

	// ── 404 Handler ──
	app.use('*', (req, res, next) => notFoundRouter(req, res, next));

	// ── JSON Parse Error Handler ──
	app.use(async (err, req, res, next) => {
		if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
			const message = await getMessageByCode('1408');
			res.set('x-request-id', v4());
			res.set('x-powered-by', global.configuration.powered_by || 'Lowert');
			return res.status(message.http_code).json(message);
		}
		next(err);
	});

	// ── Start Server ──
	let expressServer;
	if (global.configuration.secure === '1') {
		expressServer = https.createServer({
			cert: fs.readFileSync(global.configuration.certificates.public, 'utf-8'),
			key: fs.readFileSync(global.configuration.certificates.private, 'utf-8'),
		}, app).listen(httpPort);
	} else {
		expressServer = http.createServer(app).listen(httpPort);
	}

	if (!fs.existsSync('./logs')) fs.mkdirSync('./logs');

	console.log(`✅ Web server started on port ${httpPort}`);
	console.log(`🌐 ${global.configuration.base_url || `http://localhost:${httpPort}`}`);

	// ── Graceful Shutdown ──
	const gracefulShutdown = async (signal) => {
		console.log(`\n⚠️  Received ${signal}. Shutting down gracefully...`);
		expressServer.close(() => {
			console.log('✅ HTTP server closed');
		});
		try {
			await mongoose.disconnect();
			console.log('✅ MongoDB disconnected');
		} catch { /* ignore */ }
		process.exit(0);
	};

	process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
	process.on('SIGINT', () => gracefulShutdown('SIGINT'));

	return app;
};
