/**
 * Application: get_by_key.
 * @module controllers/applications/get_by_key
 */
import applications from '../../modules/application.js';

export default async (key) => {
	return applications.findOne({
		'credentials.key': key,
		is_deleted: false,
	});
};
