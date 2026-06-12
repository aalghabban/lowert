/**
 * Router: Sessions.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/sessions.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';

const router = express.Router();

// List active sessions
router.get(`/apis/sessions`, auth, async (req, res, next) => {
	try {
		const { default: getSessions } = await import('../controllers/tokens/get_sessions.js');
		const userId = res.locals.authorized.identity;
		const sessions = await getSessions(userId);
		res.locals.data = sessions.map(s => ({
			id: s._id, ip: s.ip || 'Unknown', agent: s.agent ? s.agent.substring(0, 80) : 'Unknown',
			created_at: s.created_details?.when, expires_at: s.access_token_expired,
			is_current: s.access_token?.includes(req.headers['x-user-access-token']),
		}));
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// Revoke a session
router.delete(`/apis/sessions/:id`, auth, async (req, res, next) => {
	try {
		const { default: tokens } = await import('../modules/token.js');
		const session = await tokens.findOne({ _id: req.params.id, identity: res.locals.authorized.identity, is_deleted: false });
		if (!session) throw new Error('1448');
		session.is_active = false;
		await session.save();
		res.locals.data = { message: 'Session revoked' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
