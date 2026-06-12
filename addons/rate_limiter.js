/**
 * Rate Limiter — protect API from abuse.
 * Uses express-rate-limit with configurable window and max.
 *
 * @param {object} [opts] - Override defaults
 * @param {number} [opts.windowMs] - Time window in ms (default: 15 min)
 * @param {number} [opts.max] - Max requests per window (default: 100)
 * @returns {Function} Express middleware
 */

import rateLimit from 'express-rate-limit';

// ── General rate limiter: 100 requests per 15 minutes ──
// Applies to all API endpoints globally.
// Returns 429 with code 1465 when exceeded.
export const defaultLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 100,
	standardHeaders: true,
	legacyHeaders: false,
	message: {
		code: '1465',
		http_code: 429,
		is_error: true,
		is_technical_error: false,
		developer_message: 'Too many requests. Please try again later.',
		user_message: [
			{ language: 'en', message: 'Too many requests. Please try again later.' },
			{ language: 'ar', message: 'طلبات كثيرة. يرجى المحاولة لاحقاً.' },
		],
	},
});

/** Strict limiter for auth endpoints */
// ── Strict rate limiter for auth endpoints ──
// Only 20 requests per 15 minutes for login/register/OTP.
// Prevents brute force attacks.
export const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 20,
	standardHeaders: true,
	legacyHeaders: false,
	message: {
		code: '1465',
		http_code: 429,
		is_error: true,
		is_technical_error: false,
		developer_message: 'Too many auth attempts. Please try again later.',
		user_message: [
			{ language: 'en', message: 'Too many attempts. Please try again later.' },
			{ language: 'ar', message: 'محاولات كثيرة. يرجى المحاولة لاحقاً.' },
		],
	},
});
