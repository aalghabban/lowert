/**
 * Pagination — parse pagination params from query string.
 *
 * Adds `res.locals.pagination` with `skip`, `limit`, `page` values.
 * The service layer uses these to query MongoDB.
 *
 * @example
 * // Router
 * import { paginate } from '../addons/paginate.js';
 * router.get('/apis/items', auth, paginate, service, wrapper);
 *
 * // Service (after paginate middleware)
 * const { skip, limit } = res.locals.pagination;
 * const items = await Model.find().skip(skip).limit(limit);
 * const total = await Model.countDocuments();
 * res.locals.data = {
 *   items,
 *   pagination: { page, limit, total, pages: Math.ceil(total / limit) }
 * };
 */

/**
 * Express middleware to parse pagination from query params.
 * Defaults: page=1, limit=20.
 */
// ─────────────────────────────────────────────
// Parse pagination parameters from query string.
// Defaults: page=1, limit=20 max=100.
// Exposes { skip, limit, page } in res.locals.pagination
// for use by route handlers.
// ─────────────────────────────────────────────
export const paginate = (req, res, next) => {
	const page = Math.max(1, parseInt(req.query.page) || 1);
	const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
	const skip = (page - 1) * limit;

	res.locals.pagination = { skip, limit, page };
	next();
};
