/**
 * Webhooks: get.
 * @module controllers/webhooks/get
 */
import webhooks from '../../modules/webhook.js';

export default async (ownerId) => {
	return webhooks.find({ owner: ownerId, is_deleted: false });
};
