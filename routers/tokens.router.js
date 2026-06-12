/**
 * Router: Tokens.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/tokens.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';

const router = express.Router();

// ── Create tokens using application key+secret ──
// This is the first step: get an application token.
// Then use that token to register/login users.
router.post(`/apis/tokens`, async (req, res, next) => {
	try {
		const { default: createToken } = await import('../controllers/tokens/create.js');
		if (!req.body.key || !req.body.secret) throw new Error('1430');
		res.locals.data = await createToken({
			key: req.body.key, secret: req.body.secret,
			ip: req.header('x-forwarded-for') || req.socket.remoteAddress,
			agent: req.headers['user-agent'],
		});
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// ── Refresh an expired access token ──
// Provide the refresh token from a previous login.
// Old refresh token is deactivated; new pair is issued.
router.post(`/apis/tokens/refresh`, async (req, res, next) => {
	try {
		const { default: refreshToken } = await import('../controllers/tokens/refresh.js');
		res.locals.data = await refreshToken(req.body);
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
