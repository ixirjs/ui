<script lang="ts">
	import { Input } from '$ixirjs/ui';
</script>

<Input.Root
	data-testid="root"
	presets={{
		root: { class: 'layer-root', attrs: { 'data-layer': 'root' } },
		placeholder: { class: 'layer-placeholder' }
	}}
>
	<Input.TextControl />
	<Input.Placeholder data-testid="placeholder">Search</Input.Placeholder>
</Input.Root>
