/**
 * Application model.
 * API consumers with key/secret credential pairs and RBAC group assignment.
 * @module modules/application
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// Application Schema: Third-party API consumers.
// - name/description: Identifying information.
// - credentials: Array of { key, secret (bcrypt), is_active } pairs.
// - group: ObjectId reference to RBAC group.
// The key/secret pair is used for machine-to-machine auth.
// ─────────────────────────────────────────────
const schema = new mongoose.Schema({
	name: {
		type: String,
		required: [true, '1452'],
	},

	description: {
		type: String,
		required: [true, '1453'],
	},

	logo: {
		type: String,
		default: null,
	},

	is_active: {
		type: Boolean,
		default: true,
	},

	is_deleted: {
		type: Boolean,
		default: false,
	},

	group: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'groups',
		required: [true, '1454'],
	},

	credentials: {
		type: [
			{
				key: { type: String, required: [true, '1455'] },
				secret: { type: String, required: [true, '1456'] },
				is_active: { type: Boolean, default: true },
				create_details: {
					when: { type: Date, default: Date.now },
					who: { type: mongoose.Schema.Types.ObjectId, ref: 'users', default: null },
				},
			},
		],
		validate: (value) => {
			if (Array.isArray(value) === false || value.length === 0) {
				throw new Error('1457');
			}
		},
		required: [true, '1458'],
	},

	created_details: {
		when: { type: Date, default: Date.now },
		who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
	},

	updated_details: {
		type: [
			{
				when: { type: Date, default: Date.now },
				who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
				what: { type: mongoose.Schema.Types.Mixed, default: null },
				was: { type: mongoose.Schema.Types.Mixed, default: null },
			},
		],
	},

	deleted_details: {
		type: {
			when: { type: Date, default: Date.now },
			who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
		},
	},
});

schema.index({ 'credentials.key': 1 });

export default mongoose.model('applications', schema);
