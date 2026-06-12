/**
 * Group: get.
 * @module controllers/groups/get
 */
import groups from '../../modules/group.js';

export default async () => {
	return groups.find({ is_deleted: false }).populate('permissions');
};
