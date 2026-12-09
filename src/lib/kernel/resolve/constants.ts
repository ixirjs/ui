import { MOTION_KEYS } from './motion';

export const PRESET_SKIP = new Set([
	'class',
	'attrs',
	'motion',
	'render',
	'base',
	'as',
	'variants',
	'compounds',
	'defaults',
	'attachments',
	...MOTION_KEYS
]);
