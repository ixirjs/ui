const accessibilityFeatures = [
	'Proper alt text for images passed to screen readers',
	'Meaningful initials as fallback when image fails or is absent',
	'Adequate color contrast for initials against background',
	'Image uses role="presentation" to avoid redundant announcements',
	'aria-label support for custom content'
];

const useCases = [
	{
		title: 'User Profile Pictures',
		description:
			'Display profile images in navigation bars, sidebars, and headers to identify the currently signed-in user.'
	},
	{
		title: 'Comment Threads',
		description:
			'Show author avatars alongside comments, posts, and replies in discussion boards and social feeds.'
	},
	{
		title: 'Contact Lists',
		description:
			'Represent contacts, team members, or collaborators with images or initials in lists and tables.'
	},
	{
		title: 'Avatar Groups',
		description:
			'Stack multiple avatars to show who has liked, viewed, or is participating in a shared resource.'
	},
	{
		title: 'Activity Feeds',
		description:
			'Pair avatars with activity entries to give visual context about who performed each action.'
	},
	{
		title: 'Chat Interfaces',
		description:
			'Display sender avatars in chat UIs so users can quickly identify message authors at a glance.'
	}
];

export const metadata = {
	title: 'Avatar - IXIR UI',
	description: 'Display user profile images with automatic initials fallback.',
	componentTitle: 'Avatar',
	componentDescription:
		'User profile image with automatic fallback to generated initials and customizable sizes.',
	summary: 'Display user profile pictures or initials as fallback',
	category: 'Display' as const,
	componentType: 'simple' as const,
	status: 'stable' as const,
	packageName: '@ixirjs/ui',
	importCode: "import { Avatar } from '@ixirjs/ui';",
	useCases,
	accessibility: accessibilityFeatures
};

/** Shown on the page, served by `get-example`; ordered. Every `examples/*.svelte` is listed (`model.spec.ts`). */
export const examples = [
	{ file: 'basic.svelte', title: 'Basic Avatar', description: 'Simple avatar with image' },
	{
		file: 'sizes.svelte',
		title: 'Avatar Sizes',
		description: 'Different sizes for various contexts'
	},
	{
		file: 'fallback.svelte',
		title: 'Fallback Initials',
		description: 'Automatic initials when no image is provided'
	},
	{
		file: 'group.svelte',
		title: 'Avatar Group',
		description: 'Display multiple avatars in a group'
	}
];
