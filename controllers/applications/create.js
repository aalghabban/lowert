/**
 * Application: create.
 * @module controllers/applications/create
 */
import applications from '../../modules/application.js';

export default async (application) => {
	return new applications(application).save();
};
