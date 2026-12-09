<script lang="ts">
	// Link, Swatch and Container call sites the `ixir()` plugin fuses, plus the shapes it refuses;
	// `ixir.spec.ts` renders this with and without fusion and compares the HTML.
	import { Container } from '$ixirjs/ui/components/container';
	import { Link } from '$ixirjs/ui/components/link';
	import { Swatch } from '$ixirjs/ui/components/swatch';

	let { color = '#f00', width = $bindable(0) } = $props();
</script>

<Link href="/a" class="x">Go {color}</Link>
<Link as="span">span link</Link>
<Swatch {color} />
<Swatch />
<Swatch color="" labels={{ empty: 'none' }} />
<Container name="side">plain {color}</Container>
<Container type="size" bind:clientWidth={width}>bound</Container>
