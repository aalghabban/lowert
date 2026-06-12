/**
 * Webhooks: update.
 * @module controllers/webhooks/update
 */
import webhooks from '../../modules/webhook.js';

export default async (id, updates) => {
	return webhooks.findByIdAndUpdate(id, { $set: updates }, { new: true });
};
