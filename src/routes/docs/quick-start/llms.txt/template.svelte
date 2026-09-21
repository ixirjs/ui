<script lang="ts">
	/* eslint-disable @typescript-eslint/no-unused-vars */
	import { codeBlock } from '$docs/md/template';
	import { FrontMatter } from '$docs/md/components';
	import { dialogCode, firstComponentCode } from '../codes';

	let { data } = $props();
	const { metadata, frontmatter } = $derived(data);
</script>

<FrontMatter {frontmatter} />

# {metadata.pageTitle}

{metadata.pageDescription}

## Requirements

{metadata.devNote}

{#each metadata.requirements as requirement (requirement.requirement)}
	### {requirement.requirement}

	**Version:** {requirement.version}

	{requirement.description}
{/each}

## Installation

{codeBlock(
	`# npm
npm install @ixirjs/ui

# pnpm
pnpm add @ixirjs/ui

# yarn
yarn add @ixirjs/ui

# bun
bun add @ixirjs/ui`,
	'bash'
)}

## Set up styles

{#each metadata.setupSteps as step (step.step)}
	### {step.step}. {step.title}

	{step.description}

	{codeBlock(step.code, step.language)}
{/each}

## Your first component Import a Button and render it — the default preset resolves variants, sizes
and focus rings, so no preset authoring is needed.

{codeBlock(firstComponentCode, 'svelte')}

## A compound component The same rules, one level up: parts share one Bond, exposed to every part
through the snippet argument. `bind:open` is the controlled prop and `dialog.close()` is the Bond
method — parts never write your state directly.

{codeBlock(dialogCode, 'svelte')}

## Next steps

{#each metadata.nextSteps as step (step.link)}
	- [{step.title}]({step.link}) — {step.description}
{/each}
