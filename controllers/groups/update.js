/**
 * Group: update.
 * @module controllers/groups/update
 */
import groups from '../../modules/group.js';

export default async (id, updates) => {
	return groups.findByIdAndUpdate(id, { $set: updates }, { new: true });
};
