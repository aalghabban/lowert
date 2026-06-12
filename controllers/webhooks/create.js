/**
 * Webhooks: create.
 * @module controllers/webhooks/create
 */
import webhooks from '../../modules/webhook.js';

export default async (data) => {
	return new webhooks(data).save();
};
