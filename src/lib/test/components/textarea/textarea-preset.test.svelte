<script lang="ts">
	import { Textarea } from '$ixirjs/ui';
	import { setPreset } from '$ixirjs/ui/preset';

	setPreset({
		textarea: () => ({
			class: 'textarea-theme',
			attrs: { 'data-theme': 'textarea' }
		}),
		'textarea.input': () => ({ class: 'textarea-input-theme' })
	});
</script>

<Textarea.Root data-testid="root">
	<Textarea.Input data-testid="textarea" />
</Textarea.Root>
