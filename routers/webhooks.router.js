/**
 * Router: Webhooks.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/webhooks.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';
import { SUPPORTED_EVENTS } from '../addons/webhook_dispatcher.js';

const router = express.Router();

router.post(`/apis/webhooks`, auth, async (req, res, next) => {
	try {
		const { default: create } = await import('../controllers/webhooks/create.js');
		if (!req.body.name || !req.body.url || !Array.isArray(req.body.events) || !req.body.events.length) throw new Error('1424');
		for (const ev of req.body.events) { if (!SUPPORTED_EVENTS.includes(ev)) throw new Error(`Invalid event: ${ev}`); }
		res.locals.data = await create({
			name: req.body.name, url: req.body.url, events: req.body.events,
			secret: req.body.secret || null, headers: req.body.headers || {},
			owner: res.locals.authorized.identity, retry_count: Math.min(Math.max(req.body.retry_count || 3, 1), 10),
		});
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/webhooks`, auth, async (req, res, next) => {
	try {
		const { default: get } = await import('../controllers/webhooks/get.js');
		res.locals.data = await get(res.locals.authorized.identity);
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/webhooks/:id`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/webhooks/get_by_id.js');
		const wh = await getById(req.params.id);
		if (!wh || wh.is_deleted || wh.owner.toString() !== res.locals.authorized.identity.toString()) throw new Error('1448');
		res.locals.data = wh;
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.put(`/apis/webhooks/:id`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/webhooks/get_by_id.js');
		const { default: update } = await import('../controllers/webhooks/update.js');
		const wh = await getById(req.params.id);
		if (!wh || wh.is_deleted || wh.owner.toString() !== res.locals.authorized.identity.toString()) throw new Error('1448');
		const allowed = ['name', 'url', 'secret', 'headers', 'is_active', 'retry_count'];
		const updates = {};
		for (const f of allowed) { if (req.body[f] !== undefined) updates[f] = req.body[f]; }
		if (Array.isArray(req.body.events)) {
			for (const ev of req.body.events) { if (!SUPPORTED_EVENTS.includes(ev)) throw new Error(`Invalid event: ${ev}`); }
			updates.events = req.body.events;
		}
		res.locals.data = await update(req.params.id, updates);
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.delete(`/apis/webhooks/:id`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/webhooks/get_by_id.js');
		const { default: deleteWebhook } = await import('../controllers/webhooks/delete.js');
		const wh = await getById(req.params.id);
		if (!wh || wh.is_deleted || wh.owner.toString() !== res.locals.authorized.identity.toString()) throw new Error('1448');
		await deleteWebhook(req.params.id);
		res.locals.data = { message: 'Webhook deleted' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
