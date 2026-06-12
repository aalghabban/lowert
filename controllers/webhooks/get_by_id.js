/**
 * Webhooks: get_by_id.
 * @module controllers/webhooks/get_by_id
 */
import webhooks from '../../modules/webhook.js';

export default async (id) => {
	return webhooks.findById(id);
};
