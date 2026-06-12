/**
 * Router: Totp.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/totp.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

// 2FA status
router.get('/apis/auth/2fa/status', auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/users/get_by_id.js');
		const user = await getById(res.locals.authorized.identity);
		res.locals.data = { enabled: user?.totp?.enabled || false };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// Setup — generate secret + QR
router.post('/apis/auth/2fa/setup', auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/users/get_by_id.js');
		const { generateSecret } = await import('../controllers/auth/totp.js');
		const userId = res.locals.authorized.identity;
		const user = await getById(userId);
		if (!user) throw new Error('1432');
		if (user.totp?.enabled) { res.locals.data = { enabled: true, message: '2FA already enabled' }; next(); return; }

		const { secret, qrcode: qrDataUrl } = await generateSecret(user);
		const { default: usersModel } = await import('../modules/user.js');
		await usersModel.findByIdAndUpdate(userId, { $set: { 'totp.secret': secret, 'totp.enabled': false, 'totp.setup_at': null } });
		res.locals.data = { secret, qrcode: qrDataUrl, message: 'Scan QR, then verify with /apis/auth/2fa/verify' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// Verify TOTP and enable
router.post('/apis/auth/2fa/verify', auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/users/get_by_id.js');
		const { verifyToken, enable2FA } = await import('../controllers/auth/totp.js');
		const user = await getById(res.locals.authorized.identity);
		if (!user) throw new Error('1432');
		if (!user.totp?.secret) throw new Error('1561');

		const valid = await verifyToken(req.body.token, user.totp.secret);
		if (!valid) throw new Error('1434');

		await enable2FA(res.locals.authorized.identity, user.totp.secret);
		res.locals.data = { enabled: true, message: 'Two-factor authentication enabled' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// Disable 2FA (requires password)
router.post('/apis/auth/2fa/disable', auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/users/get_by_id.js');
		const { default: compareHash } = await import('../addons/strings/compare_hash.js');
		const { disable2FA } = await import('../controllers/auth/totp.js');
		const user = await getById(res.locals.authorized.identity);
		if (!user) throw new Error('1432');
		if (!req.body.password) throw new Error('1424');
		if (!(await compareHash(req.body.password, user.password))) throw new Error('1434');
		await disable2FA(res.locals.authorized.identity);
		res.locals.data = { enabled: false, message: 'Two-factor authentication disabled' };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

// Complete login with TOTP (after password step)
router.post('/apis/auth/2fa/login', async (req, res, next) => {
	try {
		const { default: getUserById } = await import('../controllers/users/get_by_id.js');
		const { default: createToken } = await import('../controllers/tokens/create.js');
		const { verifyToken } = await import('../controllers/auth/totp.js');

		if (!req.body.temp_token || !req.body.token) throw new Error('1424');

		let decoded;
		try { decoded = jwt.verify(req.body.temp_token, global.configuration.masters.applications.secret); }
		catch { throw new Error('1451'); }

		const user = await getUserById(decoded.identity);
		if (!user) throw new Error('1432');
		if (!user.totp?.enabled || !user.totp?.secret) throw new Error('1560');

		const valid = await verifyToken(req.body.token, user.totp.secret);
		if (!valid) throw new Error('1434');

		// Invalidate temp token
		const { default: tokens } = await import('../modules/token.js');
		await tokens.updateMany({ access_token: { $in: [req.body.temp_token] } }, { $set: { is_active: false } });

		const realToken = await createToken({ _id: user._id, type: 'users', ip: req.header('x-forwarded-for') || req.socket.remoteAddress, agent: req.headers['user-agent'] });

		const { default: users } = await import('../modules/user.js');
		const populated = await users.findById(user._id).populate({ path: 'group', populate: { path: 'permissions', model: 'permissions' } });

		res.locals.data = { id: user._id, email: user.email, full_name: user.full_name, phone: user.phone || '', profile_image: user.profile_image, about: user.about || '', token: realToken, group: populated?.group, totp_enabled: true };
	} catch (err) { res.locals.error = err.message; res.locals.stack_trace = err.stack; }
	next();
}, wrapper);

export default router;
