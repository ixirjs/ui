<script lang="ts">
	// Card.Body resolves `card.content` as its base and the deprecated `card.body` key as a layer.
	import { Card } from '$ixirjs/ui/components/card';
	import { defaultPreset, setPreset } from '$ixirjs/ui/preset';
	setPreset({
		...defaultPreset,
		'card.content': () => ({ class: 'kernel-content-base' }),
		'card.body': () => ({ class: 'kernel-body-layer' })
	});
</script>

<Card.Root>
	<Card.Body data-testid="body">Body</Card.Body>
</Card.Root>
