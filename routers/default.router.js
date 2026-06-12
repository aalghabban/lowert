/**
 * Router: Default.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/default.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';

const router = express.Router();

// Health check
// ── Health check endpoint ──
// Returns basic server info: message, version, powered_by.
// Requires application-level authentication.
router.get(`/apis/handshake`, auth, async (req, res, next) => {
	try {
		res.locals.data = {
			message: 'Lowert API is running',
			version: global.configuration.version,
			powered_by: global.configuration.powered_by || 'Lowert',
		};
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// File upload (requires auth)
// ── File upload endpoint ──
// Uses multer for multipart/form-data handling.
// 10MB limit, stores in ./uploads/ with UUID filename.
// Returns { filename, url, size, mimetype }.
router.post(`/apis/uploads`, auth, async (req, res, next) => {
	try {
		const { default: upload } = await import('../controllers/generals/upload.js');
		res.locals.data = await upload(req);
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Application settings
// ── Application settings ──
// Returns name, mode, version, powered_by, otp_enabled.
router.get(`/apis/settings`, auth, async (req, res, next) => {
	try {
		const { default: getSettings } = await import('../controllers/settings/get.js');
		res.locals.data = await getSettings();
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// ── Version info ──
// Returns version and powered_by only.
router.get(`/apis/settings/version`, auth, async (req, res, next) => {
	try {
		const { default: getVersion } = await import('../controllers/settings/get_version.js');
		res.locals.data = await getVersion();
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Detailed health (uptime, memory)
// ── Detailed health check ──
// Returns uptime, memory usage (heap/rss), version, mode.
// Useful for monitoring and load balancer health checks.
router.get(`/apis/health`, auth, async (req, res, next) => {
	try {
		const { default: health } = await import('../controllers/settings/health.js');
		res.locals.data = await health();
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

export default router;
