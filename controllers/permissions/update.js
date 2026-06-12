/**
 * Permission: update.
 * @module controllers/permissions/update
 */
import permissions from '../../modules/permission.js';

export default async (id, updates) => {
	return permissions.findByIdAndUpdate(id, { $set: updates }, { new: true });
};
