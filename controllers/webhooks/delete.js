/**
 * Webhooks: delete.
 * @module controllers/webhooks/delete
 */
import webhooks from '../../modules/webhook.js';

export default async (id) => {
	return webhooks.findByIdAndUpdate(id, { $set: { is_deleted: true } }, { new: true });
};
