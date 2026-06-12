/**
 * Router: Applications.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/applications.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';
import { v4 } from 'uuid';
import saltPassword from '../addons/strings/salt_password.js';
import getById from '../controllers/applications/get_by_id.js';

const router = express.Router();

router.post(`/apis/applications`, auth, async (req, res, next) => {
	try {
		const { default: create } = await import('../controllers/applications/create.js');
		const { default: getGroupByKey } = await import('../controllers/groups/get_by_key.js');

		let group = req.body.group || null;
		if (req.body.group_key) {
			const g = await getGroupByKey(req.body.group_key);
			if (g) group = g._id;
		}

		res.locals.data = await create({
			name: req.body.name, description: req.body.description || '', logo: req.body.logo || null, group,
			credentials: [{
				key: req.body.key || v4().replace(/-/g, '').substring(0, 24),
				secret: req.body.secret || v4().replace(/-/g, '').substring(0, 32),
				is_active: true,
				create_details: { when: Date.now(), who: res.locals.authorized?.identity || null },
			}],
		});
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/applications`, auth, async (req, res, next) => {
	try {
		const { default: get } = await import('../controllers/applications/get.js');
		res.locals.data = await get();
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/applications/:id`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/applications/get_by_id.js');
		const app = await getById(req.params.id);
		if (!app || app.is_deleted) throw new Error('1448');
		res.locals.data = app;
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.put(`/apis/applications/:id`, auth, async (req, res, next) => {
	try {
		const { default: update } = await import('../controllers/applications/update.js');
		const { default: getGroupByKey } = await import('../controllers/groups/get_by_key.js');
		const allowedFields = ['name', 'description', 'logo', 'group'];
		if (req.body.group_key) {
			const g = await getGroupByKey(req.body.group_key);
			if (g) req.body.group = g._id;
			allowedFields.push('group');
		}
		const updates = {};
		for (const f of allowedFields) { if (req.body[f] !== undefined) updates[f] = req.body[f]; }
		const app = await update(req.params.id, updates);
		if (!app || app.is_deleted) throw new Error('1448');
		res.locals.data = app;
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.post(`/apis/applications/:id/regenerate`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/applications/get_by_id.js');
		const { default: update } = await import('../controllers/applications/update.js');
		const app = await getById(req.params.id);
		if (!app || app.is_deleted) throw new Error('1448');

		const newKey = v4().replace(/-/g, '').substring(0, 24);
		const rawSecret = v4().replace(/-/g, '').substring(0, 32);
		const saltedSecret = await saltPassword(rawSecret);

		const updatedApp = await update(req.params.id, {
			credentials: [
				...app.credentials.map(c => ({ ...c.toObject?.() || c, is_active: false })),
				{ key: newKey, secret: saltedSecret.password, is_active: true, create_details: { when: Date.now(), who: res.locals.authorized?.identity || null } },
			],
		});
		res.locals.data = { message: 'Credentials regenerated', application_id: app._id, credentials: { key: newKey, secret: rawSecret } };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.patch(`/apis/applications/:id/status`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/applications/get_by_id.js');
		const { default: update } = await import('../controllers/applications/update.js');
		const app = await getById(req.params.id);
		if (!app || app.is_deleted) throw new Error('1448');
		const newStatus = !app.is_active;
		await update(req.params.id, { is_active: newStatus });
		res.locals.data = { message: newStatus ? 'Activated' : 'Deactivated', is_active: newStatus };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.delete(`/apis/applications/:id`, auth, async (req, res, next) => {
	try {
		const { default: deleteApp } = await import('../controllers/applications/delete.js');
		const app = await deleteApp(req.params.id);
		if (!app) throw new Error('1448');
		res.locals.data = { message: 'Application deleted' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
