/**
 * Token: refresh.
 * @module controllers/tokens/refresh
 */
import jwt from 'jsonwebtoken';
import moment from 'moment';
import tokens from '../../modules/token.js';
import differenceBetweenNewDatesInSeconds from '../../addons/strings/difference_between_new_dates_in_seconds.js';

export default async (details) => {
	if (!details.refresh_token) {
		throw new Error('1436');
	}

	const decoded = jwt.decode(details.refresh_token);
	if (!decoded || !decoded.identity || !decoded.type) {
		throw new Error('1437');
	}

	const existingToken = await tokens.findOne({
		refresh_token: details.refresh_token,
		is_active: true,
		is_deleted: false,
	});

	if (!existingToken) {
		throw new Error('1437');
	}

	// Verify the refresh token
	jwt.verify(details.refresh_token, global.configuration.masters.applications.secret);

	// Deactivate old token
	existingToken.is_active = false;
	await existingToken.save();

	// Generate new tokens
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
		{ identity: decoded.identity, type: decoded.type },
		global.configuration.masters.applications.secret,
		{ expiresIn: accessTokenExpirationInSeconds },
	);

	let refreshToken = jwt.sign(
		{ identity: decoded.identity, type: decoded.type },
		global.configuration.masters.applications.secret,
		{ expiresIn: refreshTokenExpirationInSeconds },
	);

	let newToken = {
		refresh_token: refreshToken,
		access_token: [accessToken],
		refresh_token_expired: refreshTokenExpirationIn,
		access_token_expired: accessTokenExpirationIn,
		identity: existingToken.identity,
		is_active: true,
		type: decoded.type,
		ip: existingToken.ip,
		agent: existingToken.agent,
	};

	if (!global.configuration.tokens.enable_multi_login) {
		await tokens.updateMany(
			{ identity: newToken.identity, type: decoded.type, is_active: true },
			{ $set: { is_active: false } },
		);
	}

	await new tokens(newToken).save();

	return {
		access_token: accessToken,
		refresh_token: refreshToken,
		max_age_access_token: accessTokenExpirationInSeconds,
		max_age_refresh_token: refreshTokenExpirationInSeconds,
		version: global.configuration.version,
	};
};
