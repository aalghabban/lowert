/**
 * Router: Auth.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/auth.router
 */
import express from 'express';
import wrapper from '../middlewares/wrapper.js';
import auth from '../middlewares/auth/index.js';
import sendEmail from '../addons/emails/send_email.js';

const router = express.Router();

// Register with email + password
router.post(`/apis/auth/register`, async (req, res, next) => {
	try {
		const { default: register } = await import('../controllers/auth/register.js');
		res.locals.data = await register(req.body);

		// Welcome email + webhook
		if (res.locals.data?.email) {
			try {
				await sendEmail(res.locals.data.email, 'welcome', { name: res.locals.data.full_name || res.locals.data.email });
			} catch { /* ignore */ }
			try {
				const { default: dispatch } = await import('../addons/webhook_dispatcher.js');
				await dispatch('user.registered', { user_id: res.locals.data.id, email: res.locals.data.email });
			} catch { /* ignore */ }
		}
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Login with email + password
router.post(`/apis/auth/login`, async (req, res, next) => {
	try {
		const { default: login } = await import('../controllers/auth/login.js');
		res.locals.data = await login({
			...req.body,
			ip: req.header('x-forwarded-for') || req.socket.remoteAddress,
			agent: req.headers['user-agent'],
		});

		// Login notification + webhook
		if (res.locals.data?.email && !res.locals.data?.requires_2fa) {
			try {
				await sendEmail(res.locals.data.email, 'login_notification', {
					name: res.locals.data.full_name || res.locals.data.email,
					time: new Date().toISOString().replace('T', ' ').substring(0, 19),
					ip: req.header('x-forwarded-for') || req.socket.remoteAddress || 'Unknown',
					device: (req.headers['user-agent'] || '').substring(0, 120),
				});
			} catch { /* ignore */ }
			try {
				const { default: dispatch } = await import('../addons/webhook_dispatcher.js');
				await dispatch('user.login', { user_id: res.locals.data.id, email: res.locals.data.email });
			} catch { /* ignore */ }
		}
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Generate OTP for passwordless login
router.post(`/apis/auth/otp`, async (req, res, next) => {
	try {
		const { default: generateOtp } = await import('../controllers/auth/generate_otp.js');
		const result = await generateOtp({ email: req.body.email });

		const { default: otps } = await import('../modules/otp.js');
		const otp = await otps.findOne({ user: result.user, used_for: 'login', is_used: false, is_expired: false }).sort({ created_details: -1 });

		if (otp) {
			try {
				await sendEmail(result.email, 'login_otp', {
					otpCode: otp.code,
					expiry: `${global.configuration.otp.duration} minutes`,
				});
			} catch (emailErr) { console.warn('⚠️ OTP email failed:', emailErr.message); }
		}
		res.locals.data = { user: result.user, email: result.email };
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Verify OTP and login
router.post(`/apis/auth/otp/verify`, async (req, res, next) => {
	try {
		const { default: loginWithOtp } = await import('../controllers/auth/login_with_otp.js');
		res.locals.data = await loginWithOtp({
			...req.body,
			ip: req.header('x-forwarded-for') || req.socket.remoteAddress,
			agent: req.headers['user-agent'],
		});
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Forgot password — send reset code
router.post(`/apis/auth/forgot-password`, async (req, res, next) => {
	try {
		const { default: forgotPassword } = await import('../controllers/auth/forgot_password.js');
		const result = await forgotPassword({ email: req.body.email });

		const { default: otps } = await import('../modules/otp.js');
		const otp = await otps.findOne({ user: result.user, used_for: 'reset_password', is_used: false, is_expired: false }).sort({ created_details: -1 });

		if (otp) {
			try {
				await sendEmail(result.email, 'password_reset', {
					name: result.email.split('@')[0],
					otpCode: otp.code,
					expiry: `${global.configuration.otp.duration} minutes`,
				});
			} catch (emailErr) { console.warn('⚠️ Reset email failed:', emailErr.message); }
		}
		res.locals.data = { message: 'If the email exists, a reset code has been sent' };
	} catch (err) {
		res.locals.data = { message: 'If the email exists, a reset code has been sent' };
	}
	next();
}, wrapper);

// Reset password with code
router.post(`/apis/auth/reset-password`, async (req, res, next) => {
	try {
		const { default: resetPassword } = await import('../controllers/auth/reset_password.js');
		res.locals.data = await resetPassword(req.body);
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Email verification — send code
router.post(`/apis/auth/send-verification`, auth, async (req, res, next) => {
	try {
		const { default: getById } = await import('../controllers/users/get_by_id.js');
		const { default: generateOtp } = await import('../controllers/auth/generate_otp.js');

		const user = await getById(res.locals.authorized.identity);
		if (!user) throw new Error('1432');

		if (user.is_email_verified) { res.locals.data = { message: 'Email already verified' }; next(); return; }

		const result = await generateOtp({ email: user.email, used_for: 'verify_email' });
		const { default: otps } = await import('../modules/otp.js');
		const otp = await otps.findOne({ user: result.user, used_for: 'verify_email', is_used: false, is_expired: false }).sort({ created_details: -1 });

		if (otp) {
			try { await sendEmail(user.email, 'login_otp', { otpCode: otp.code, expiry: `${global.configuration.otp.duration} minutes`, purpose: 'verify_email' }); }
			catch (e) { console.warn('⚠️ Verification email failed:', e.message); }
		}
		res.locals.data = { message: 'Verification code sent' };
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Verify email with code
router.post(`/apis/auth/verify-email`, auth, async (req, res, next) => {
	try {
		const { default: verifyEmail } = await import('../controllers/auth/verify_email.js');
		res.locals.data = await verifyEmail(req.body);
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

// Logout
router.post(`/apis/auth/logout`, auth, async (req, res, next) => {
	try {
		const { default: tokens } = await import('../modules/token.js');
		await tokens.updateMany(
			{ identity: res.locals.authorized.identity, type: res.locals.authorized.type, is_active: true },
			{ $set: { is_active: false } },
		);
		res.locals.data = { message: 'Logged out successfully' };
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
	}
	next();
}, wrapper);

export default router;
