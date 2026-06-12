/**
 * Auth chain entry point.
 * Runs authenticate → authorize → audit in sequence.
 * Catches any errors and passes to wrapper.
 * @module middlewares/auth
 */
import authenticate from './authenticate.js';
import authorize from './authorize.js';
import audit from './audit.js';
import wrapper from '../wrapper.js';
import getMessageByCode from '../../addons/get_message_by_code.js';

export default async (req, res, next) => {
	try {
		res.locals.authorized = await authenticate(req, res);
		await authorize(req, res);
		await audit(req, res.locals.authorized);
		next();
	} catch (err) {
		res.locals.error = err.message;
		res.locals.stack_trace = err.stack;
		await wrapper(req, res, next);
	}
};
