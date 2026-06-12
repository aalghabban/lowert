/**
 * Safely deep-clone an object via JSON parse/stringify.
 * Returns the original value if serialization fails.
 *
 * @param {*} obj - Value to deep-clone
 * @returns {*} Deep-cloned copy or original value
 */

export default (obj) => {
	try {
		return JSON.parse(JSON.stringify(obj));
	} catch {
		return obj;
	}
};
