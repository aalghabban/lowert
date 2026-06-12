/**
 * Input Validation — reusable Express validation chains.
 *
 * Uses express-validator to validate request body fields.
 *
 * @example
 * import { body, validate } from '../addons/validate.js';
 *
 * router.post('/apis/items',
 *   auth,
 *   body('email').isEmail(),
 *   body('name').notEmpty(),
 *   validate,
 *   service,
 *   wrapper
 * );
 */

import { body, validationResult } from 'express-validator';

export { body };

/**
 * Express middleware — checks validation results and returns standardized 400 error.
 */
// ─────────────────────────────────────────────
// Validation middleware: checks express-validator results.
// If validation fails, returns 400 with first error message.
// Always returns unified message format.
// ─────────────────────────────────────────────
export const validate = (req, res, next) => {
	const errors = validationResult(req);
	if (!errors.isEmpty()) {
		const first = errors.array()[0];
		return res.status(400).json({
			code: '1424',
			http_code: 400,
			is_error: true,
			is_technical_error: false,
			developer_message: first.msg,
			user_message: [
				{ language: 'en', message: first.msg },
				{ language: 'ar', message: 'بيانات الإدخال غير صحيحة.' },
			],
			data: null,
			stack_trace: null,
		});
	}
	next();
};
