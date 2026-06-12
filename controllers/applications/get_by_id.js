/**
 * Application: get_by_id.
 * @module controllers/applications/get_by_id
 */
import applications from '../../modules/application.js';

export default async (id) => {
	return applications.findById(id);
};
