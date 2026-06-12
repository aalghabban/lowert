/**
 * Application: get.
 * @module controllers/applications/get
 */
import applications from '../../modules/application.js';

export default async () => {
	return applications.find({ is_deleted: false });
};
