/**
 * Two-tier JWT authentication.
 * Checks x-app-access-token for Application-type endpoints.
 * Checks x-user-access-token for User-type endpoints.
 * Removes path parameters for permission matching.
 * @module middlewares/auth/authenticate
 * @throws 1447 - No valid token
 * @throws 1449 - No permission definition
 * @throws 1451 - Invalid/expired token
 * @throws 1541 - Missing app token
 * @throws 1542 - Missing user token
 */
import jwt from 'jsonwebtoken';
import getByAccessToken from '../../controllers/tokens/get_by_access_token.js';
import getByPathAndMethod from '../../controllers/permissions/get_by_path_and_method.js';

export default async (req) => {
	// ─────────────────────────────────────────────
	// Step 1: Normalize the request path by replacing
	// actual parameter values (e.g. "abc123") with their
	// parameter names (e.g. ":id"). This allows us to match
	// against the stored permission path patterns.
	// Example: /apis/users/abc123 → /apis/users/:id
	// ─────────────────────────────────────────────
	let cleanPath = removePathParams(req.path, req.params);

	// ─────────────────────────────────────────────
	// Step 2: Look up the permission definition for
	// this path + method combination. If no permission
	// exists, the endpoint is not registered and should
	// not be accessible.
	// 1449 = No permission definition found (unregistered endpoint)
	// ─────────────────────────────────────────────
	let permission = await getByPathAndMethod(cleanPath, req.method);

	if (!permission) {
		throw new Error('1449');
	}

	// ─────────────────────────────────────────────
	// Step 3: Determine which token type is required
	// and extract the appropriate token from headers.
	// The permission.type array can contain:
	//   ["Applications"] — requires x-app-access-token (machine-to-machine)
	//   ["Users"]        — requires x-user-access-token (end user)
	//   Both            — either token is accepted
	// ─────────────────────────────────────────────
	let applicationAccessToken = req.headers['x-app-access-token'];
	let userAccessToken = req.headers['x-user-access-token'];
	let authorized = null;

	// ── Check Application Token (for API-to-API communication) ──
	if (permission.type.indexOf('Applications') !== -1) {
		if (applicationAccessToken === undefined || applicationAccessToken === null) {
			throw new Error('1541'); // 1541 = Application access token is required
		}

		// Verify the JWT signature and expiration
		jwt.verify(applicationAccessToken, global.configuration.masters.applications.secret);

		// Look up the token in MongoDB to ensure it's still active
		// (not revoked by logout or admin)
		authorized = await getByAccessToken(applicationAccessToken);
		if (authorized) {
			return authorized;
		}
	}

	// ── Check User Token (for end-user operations) ──
	if (permission.type.indexOf('Users') !== -1) {
		if (userAccessToken === undefined || userAccessToken === null) {
			throw new Error('1542'); // 1542 = User access token is required
		}

		jwt.verify(userAccessToken, global.configuration.masters.applications.secret);
		authorized = await getByAccessToken(userAccessToken);
		if (authorized) {
			return authorized;
		}
	}

	// ─────────────────────────────────────────────
	// Fallback: If an endpoint has type ["Users"] but
	// the caller provided an application token, try
	// to authenticate with the app token instead.
	// This is useful for server-side operations where
	// no user context exists.
	// ─────────────────────────────────────────────
	if (permission.type.indexOf('Applications') === -1 && permission.type.indexOf('Users') !== -1) {
		if (applicationAccessToken) {
			try {
				jwt.verify(applicationAccessToken, global.configuration.masters.applications.secret);
				authorized = await getByAccessToken(applicationAccessToken);
				// Allow application tokens to call user endpoints
			} catch {
				// Ignore application token fallback errors
			}
		}
	}

	// ── No valid token was found for any type ──
	// 1447 = Unable to authenticate (no valid token provided)
	if (authorized === null) {
		throw new Error('1447');
	}

	return authorized;
};

/**
 * Normalize a request path by replacing actual parameter values
 * with their parameter name placeholders.
 *
 * This allows the permission lookup to match dynamic routes correctly.
 * For example:
 *   Input:  /apis/users/6a2c3d90a87b57e1ce3da5e0  with params { id: "6a2c3d90..." }
 *   Output: /apis/users/:id
 *
 * @param {string} path - The raw Express request path
 * @param {object} params - Express route parameters (req.params)
 * @returns {string} Normalized path with :param placeholders
 */
function removePathParams(path, params) {
	let cleanPath = path;
	// Replace actual param values with their param names
	for (let param in params) {
		const paramValue = params[param];
		if (paramValue) {
			cleanPath = cleanPath.replace(`/${paramValue}`, `/:${param}`);
		}
	}

	// Remove trailing slash if present
	cleanPath = cleanPath.replace(/\/$/, '');
	return cleanPath;
}
