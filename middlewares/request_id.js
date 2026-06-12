/**
 * Request ID middleware.
 * Injects UUID v4 into x-request-id header and app name into x-powered-by.
 * @module middlewares/request_id
 */
import { v4 } from 'uuid';

export default (req, res, next) => {
	req.headers['x-request-id'] = v4();
	res.set('x-request-id', req.headers['x-request-id']);
	res.set('x-powered-by', global.configuration.powered_by || 'Lowert');
	next();
};
