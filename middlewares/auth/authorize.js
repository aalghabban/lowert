/**
 * RBAC authorization.
 * Fetches user/app group, verifies group has the required permission.
 * @module middlewares/auth/authorize
 * @throws 1448 - Resource not found
 * @throws 1449 - No permission definition
 * @throws 1450 - Access denied
 */
import getById from '../../controllers/groups/get_by_id.js';
import getByPathAndMethod from '../../controllers/permissions/get_by_path_and_method.js';
import getApplicationById from '../../controllers/applications/get_by_id.js';
import getUserById from '../../controllers/users/get_by_id.js';

export default async (req, res) => {
	// ── Fetch the full user or application document ──
	// The authenticate middleware only gives us { identity, type }.
	// Here we need the full document to get the user's group.
	let authorized_ =
		res.locals.authorized.type === 'users'
			? await getUserById(res.locals.authorized.identity)
			: await getApplicationById(res.locals.authorized.identity);


	// ── Verify the user/app still exists in the database ──
	// It might have been deleted between authentication and authorization
	if (!authorized_) {
		throw new Error('1448'); // 1448 = Resource not found (user/app deleted)
	}


	// ── Verify the user/app is still active ──
	// An admin might have deactivated the account
	if (authorized_.is_active !== true) {
		throw new Error('1450'); // 1450 = Account deactivated, access denied
	}


	// Application tokens use their own group
	// ── Fetch the user's RBAC group ──
	// The group contains the array of permissions the user has.
	// If the group is deactivated or doesn't exist, deny access.
	let group = await getById(authorized_.group);

	if (!group || !group.is_active) {
		throw new Error('1450'); // 1450 = Group deactivated or missing
	}


	let path = req.path;
	for (var prop in req.params) {
		const val = req.params[prop];
		if (val) {
			path = path.replace('/' + val, '/:' + prop);
		}
	}

	// ── Check if the user's group has the required permission ──
	// We look up the permission by path + method, then check
	// if the group's permission array includes this permission.
	// If not, the user doesn't have access to this endpoint.
	let permission = await getByPathAndMethod(path, req.method);
	if (permission === null) {
		throw new Error('1449'); // 1449 = No permission definition
	}

	// Compare permission IDs to see if group has access
	let hasPermission = group.permissions.find(
		(x) => x._id.toString() === permission._id.toString(),
	);

	if (hasPermission === undefined) {
		throw new Error('1450'); // 1450 = Group does not have this permission
	}

};
