/**
 * Group: get_by_key.
 * @module controllers/groups/get_by_key
 */
import groups from '../../modules/group.js';

export default async (key) => {
	return groups.findOne({ key: key, is_deleted: false });
};
