/**
 * Router: Permissions.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/permissions.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';

const router = express.Router();

router.post(`/apis/permissions`, auth, async (req, res, next) => {
	try {
		const { default: create } = await import('../controllers/permissions/create.js');
		if (!req.body.name || !req.body.path || !req.body.method || !req.body.key) throw new Error('1424');
		res.locals.data = await create({
			name: req.body.name, description: req.body.description || '',
			path: req.body.path, method: req.body.method.toUpperCase(),
			type: req.body.type, key: req.body.key, is_active: true,
		});
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/permissions`, auth, async (req, res, next) => {
	try {
		const { default: get } = await import('../controllers/permissions/get.js');
		res.locals.data = await get();
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/permissions/:id`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/permissions/get_by_id.js');
		const perm = await getById(req.params.id);
		if (!perm || perm.is_deleted) throw new Error('1448');
		res.locals.data = perm;
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.put(`/apis/permissions/:id`, auth, async (req, res, next) => {
	try {
		const { default: update } = await import('../controllers/permissions/update.js');
		const allowed = ['name', 'description', 'path', 'method', 'type', 'key', 'is_active', 'is_listed'];
		const updates = {};
		for (const f of allowed) { if (req.body[f] !== undefined) updates[f] = f === 'method' ? req.body[f].toUpperCase() : req.body[f]; }
		const perm = await update(req.params.id, updates);
		if (!perm || perm.is_deleted) throw new Error('1448');
		res.locals.data = perm;
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.delete(`/apis/permissions/:id`, auth, async (req, res, next) => {
	try {
		const { default: deletePerm } = await import('../controllers/permissions/delete.js');
		const perm = await deletePerm(req.params.id);
		if (!perm) throw new Error('1448');
		res.locals.data = { message: 'Permission deleted' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
