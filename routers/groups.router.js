/**
 * Router: Groups.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/groups.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';

const router = express.Router();

// CREATE
router.post(`/apis/groups`, auth, async (req, res, next) => {
	try {
		const { default: create } = await import('../controllers/groups/create.js');
		const { default: getPermByKey } = await import('../controllers/permissions/get_by_key.js');
		if (!req.body.name || !req.body.key) throw new Error('1424');
		const data = { name: req.body.name, description: req.body.description, key: req.body.key, is_active: true, permissions: [] };
		if (Array.isArray(req.body.permissions)) {
			for (const pk of req.body.permissions) {
				const p = await getPermByKey(pk);
				if (p) data.permissions.push(p._id);
			}
		}
		res.locals.data = await create(data);
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// LIST
router.get(`/apis/groups`, auth, async (req, res, next) => {
	try {
		const { default: get } = await import('../controllers/groups/get.js');
		res.locals.data = await get();
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// GET BY ID
router.get(`/apis/groups/:id`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/groups/get_by_id.js');
		const group = await getById(req.params.id);
		if (!group || group.is_deleted) throw new Error('1448');
		res.locals.data = group;
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// UPDATE
router.put(`/apis/groups/:id`, auth, async (req, res, next) => {
	try {
		const { default: update } = await import('../controllers/groups/update.js');
		const { default: getPermByKey } = await import('../controllers/permissions/get_by_key.js');
		const allowed = ['name', 'description', 'key', 'is_active', 'is_listed'];
		const updates = {};
		for (const f of allowed) { if (req.body[f] !== undefined) updates[f] = req.body[f]; }
		if (Array.isArray(req.body.permissions)) {
			const ids = [];
			for (const pk of req.body.permissions) { const p = await getPermByKey(pk); if (p) ids.push(p._id); }
			if (ids.length) updates.permissions = ids;
		}
		const g = await update(req.params.id, updates);
		if (!g || g.is_deleted) throw new Error('1448');
		res.locals.data = g;
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// DELETE
router.delete(`/apis/groups/:id`, auth, async (req, res, next) => {
	try {
		const { default: deleteGroup } = await import('../controllers/groups/delete.js');
		const g = await deleteGroup(req.params.id);
		if (!g) throw new Error('1448');
		res.locals.data = { message: 'Group deleted' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
