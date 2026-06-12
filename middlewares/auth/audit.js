/**
 * Audit trail middleware.
 * Adds created_details/updated_details/deleted_details based on HTTP method.
 * On PUT, computes diff between previous and new values.
 * @module middlewares/auth/audit
 */
import mongoose from 'mongoose';

export default async (req, authorized) => {
	switch (req.method) {
		case 'POST':
			req.body.created_details = {};
			req.body.created_details.who = authorized.identity;
			req.body.created_details.when = Date.now();
			break;
		case 'DELETE':
			req.body.deleted_details = {};
			req.body.is_deleted = true;
			req.body.deleted_details.who = authorized.identity;
			req.body.deleted_details.when = Date.now();
			break;
		case 'PUT':
		case 'PATCH':
			req.body.updated_details = {};
			req.body.updated_details.what = JSON.stringify(req.body);
			req.body.updated_details.who = authorized.identity;
			req.body.updated_details.when = Date.now();
			req.body.updated_details.was = await applyAuditDiff(req, req.body);
			break;
	}
};

async function applyAuditDiff(req, body) {
	const modelName = req.model_name || req.url?.split('/').pop();
	if (body._id && mongoose.models[modelName]) {
		const Model = mongoose.models[modelName];
		try {
			const previous = await Model.findById(body._id).lean();
			if (previous !== null) {
				const diff = getDiff(previous, body);
				delete diff._id;
				if (Object.keys(diff).length > 0) {
					return diff;
				}
			}
		} catch {
			// Model not found or query error, skip diff
		}
	}

	return null;
}

function getDiff(oldDoc, newDoc) {
	const changes = {};
	for (const key in newDoc) {
		if (key === 'updated_details' || key === 'created_details' || key === 'deleted_details')
			continue;

		changes[key] = oldDoc[key];
	}
	return changes;
}
