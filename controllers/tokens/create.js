/**
 * Token: create.
 * @module controllers/tokens/create
 */
import getByKey from '../applications/get_by_key.js';
import compareHash from '../../addons/strings/compare_hash.js';
import jwt from 'jsonwebtoken';
import moment from 'moment';
import differenceBetweenNewDatesInSeconds from '../../addons/strings/difference_between_new_dates_in_seconds.js';
import tokens from '../../modules/token.js';

export default async (details) => {
	let application = null;

	if (details.hasOwnProperty('_id')) {
		// Create token for an identity directly (user or app)
		return await generateToken(details._id, details.type || 'users');
	}

	// Create token using application key/secret
	application = await getByKey(details.key);

	if (application === null) {
		throw new Error('1422');
	}

	if ((await compareHash(details.secret, application.credentials[0].secret)) === false) {
		throw new Error('1423');
	}

	return await generateToken(application._id, 'applications', details.ip, details.agent);
};

async function generateToken(identity, type, ip, agent) {
	let accessTokenExpirationIn = moment()
		.add(
			global.configuration.tokens.expiration.access_token.duration,
			global.configuration.tokens.expiration.access_token.unit,
		)
		.format('YYYY/MM/DD HH:mm:ss');

	let refreshTokenExpirationIn = moment()
		.add(
			global.configuration.tokens.expiration.refresh_token.duration,
			global.configuration.tokens.expiration.refresh_token.unit,
		)
		.format('YYYY/MM/DD HH:mm:ss');

	let accessTokenExpirationInSeconds = await differenceBetweenNewDatesInSeconds(
		accessTokenExpirationIn,
	);

	let refreshTokenExpirationInSeconds = await differenceBetweenNewDatesInSeconds(
		refreshTokenExpirationIn,
	);

	let accessToken = jwt.sign(
		{ identity: identity.toString(), type: type },
		global.configuration.masters.applications.secret,
		{
			expiresIn: accessTokenExpirationInSeconds,
		},
	);

	let refreshToken = jwt.sign(
		{ identity: identity.toString(), type: type },
		global.configuration.masters.applications.secret,
		{
			expiresIn: refreshTokenExpirationInSeconds,
		},
	);

	const mongoose = (await import('mongoose')).default;
	const identityId = typeof identity === 'string' ? new mongoose.Types.ObjectId(identity) : identity;

	let token = {
		refresh_token: refreshToken,
		access_token: [accessToken],
		refresh_token_expired: refreshTokenExpirationIn,
		access_token_expired: accessTokenExpirationIn,
		identity: identityId,
		is_active: true,
		type: type,
	};

	if (ip) token.ip = ip;
	if (agent) token.agent = agent;

	if (!global.configuration.tokens.enable_multi_login) {
		await tokens.updateMany(
			{ identity: token.identity, type: type, is_active: true },
			{ $set: { is_active: false } },
		);
	}

	await new tokens(token).save();

	return {
		access_token: accessToken,
		refresh_token: refreshToken,
		max_age_access_token: accessTokenExpirationInSeconds,
		max_age_refresh_token: refreshTokenExpirationInSeconds,
		version: global.configuration.version,
	};
}
