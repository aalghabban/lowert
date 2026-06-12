/**
 * Router: Users.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/users.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';
import sendEmail from '../addons/emails/send_email.js';

const router = express.Router();

// ── My Profile ──

router.get(`/apis/user`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/users/get_by_id.js');
		const user = await getById(res.locals.authorized.identity);
		if (!user) throw new Error('1432');
		res.locals.data = {
			id: user._id, email: user.email, full_name: user.full_name, phone: user.phone || '',
			profile_image: user.profile_image, about: user.about || '',
			is_email_verified: user.is_email_verified, last_login: user.last_login,
			created_at: user.created_details?.when,
		};
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.put(`/apis/user`, auth, async (req, res, next) => {
	try {
		const { default: update } = await import('../controllers/users/update.js');
		const allowed = ['full_name', 'phone', 'about', 'profile_image'];
		const updates = {};
		for (const f of allowed) { if (req.body[f] !== undefined) updates[f] = req.body[f]; }
		const user = await update(res.locals.authorized.identity, updates);
		if (!user) throw new Error('1432');
		res.locals.data = { id: user._id, email: user.email, full_name: user.full_name, phone: user.phone || '', profile_image: user.profile_image, about: user.about || '' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.put(`/apis/user/password`, auth, async (req, res, next) => {
	try {
		const { default: updatePassword } = await import('../controllers/users/update_password.js');
		const { default: getById } = await import('../controllers/users/get_by_id.js');

		const userId = res.locals.authorized.identity;
		await updatePassword(userId, req.body.current_password, req.body.new_password);
		res.locals.data = { message: 'Password changed successfully' };

		// Webhook
		try {
			const { default: dispatch } = await import('../addons/webhook_dispatcher.js');
			const user = await getById(userId);
			await dispatch('user.password_changed', { user_id: userId, email: user?.email });
		} catch { /* ignore */ }

		// Email notification
		try {
			const user = await getById(userId);
			if (user?.email) await sendEmail(user.email, 'password_changed', {
				name: user.full_name || user.email,
				time: new Date().toISOString().replace('T', ' ').substring(0, 19),
				ip: req.header('x-forwarded-for') || req.socket.remoteAddress || 'Unknown',
			});
		} catch (e) { console.warn('⚠️ Password changed email failed:', e.message); }
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// ── Admin: User Management ──

router.post(`/apis/users`, auth, async (req, res, next) => {
	try {
		const { default: create } = await import('../controllers/users/create.js');
		const { default: getByKey } = await import('../controllers/groups/get_by_key.js');

		const data = { email: req.body.email, password: req.body.password, full_name: req.body.full_name, phone: req.body.phone || '', about: req.body.about || '', is_active: true, group: null };
		if (!data.email || !data.full_name) throw new Error('1424');

		if (req.body.group_key) {
			const group = await getByKey(req.body.group_key);
			if (group) data.group = group._id;
		} else if (req.body.group) data.group = req.body.group;

		const user = await create(data);
		res.locals.data = { id: user._id, email: user.email, full_name: user.full_name, phone: user.phone, is_active: user.is_active };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/users`, auth, async (req, res, next) => {
	try {
		const { default: getUsers } = await import('../controllers/users/get.js');
		res.locals.data = await getUsers();
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/users/search`, auth, async (req, res, next) => {
	try {
		const { default: search } = await import('../controllers/users/search.js');
		if (!req.query.q) throw new Error('1424');
		res.locals.data = await search(req.query.q);
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.get(`/apis/users/:id`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/users/get_by_id.js');
		const user = await getById(req.params.id);
		if (!user || user.is_deleted) throw new Error('1432');
		res.locals.data = { id: user._id, email: user.email, full_name: user.full_name, phone: user.phone || '', profile_image: user.profile_image, about: user.about || '', is_active: user.is_active, is_email_verified: user.is_email_verified, last_login: user.last_login, created_at: user.created_details?.when };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.put(`/apis/users/:id`, auth, async (req, res, next) => {
	try {
		const { default: update } = await import('../controllers/users/update.js');
		const { default: getByKey } = await import('../controllers/groups/get_by_key.js');
		const allowed = ['full_name', 'phone', 'about', 'profile_image', 'is_active', 'is_email_verified'];
		const updates = {};
		for (const f of allowed) { if (req.body[f] !== undefined) updates[f] = req.body[f]; }
		if (req.body.group_key) {
			const group = await getByKey(req.body.group_key);
			if (group) updates.group = group._id;
		}
		const user = await update(req.params.id, updates);
		if (!user || user.is_deleted) throw new Error('1432');
		res.locals.data = { id: user._id, email: user.email, full_name: user.full_name, phone: user.phone, is_active: user.is_active, group: user.group };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

router.delete(`/apis/users/:id`, auth, async (req, res, next) => {
	try {
		const { default: deleteUser } = await import('../controllers/users/delete.js');
		const user = await deleteUser(req.params.id);
		if (!user) throw new Error('1432');
		res.locals.data = { message: 'User deleted successfully' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
