<script lang="ts">
	// A directly mounted `HtmlElement` (and `SvgElement`) whose `as`, `preset` and `class` change after mount: it has
	// always followed all three, and resolving through `Kernel.element` must not pin them at init.
	import { setPreset } from '$ixirjs/ui/preset';
	import { HtmlElement, SvgElement } from '$ixirjs/ui/kernel/element';

	let as = $state<'div' | 'section'>('div');
	let preset = $state<'button' | 'badge'>('button');
	let klass = $state('one');
	let svgAs = $state<'g' | 'circle'>('g');

	setPreset({ button: () => ({ class: 'from-button' }), badge: () => ({ class: 'from-badge' }) });
</script>

<button data-testid="flip-as" onclick={() => (as = as === 'div' ? 'section' : 'div')}>as</button>
<button
	data-testid="flip-preset"
	onclick={() => (preset = preset === 'button' ? 'badge' : 'button')}>preset</button
>
<button data-testid="flip-class" onclick={() => (klass = klass === 'one' ? 'two' : 'one')}
	>class</button
>

<HtmlElement data-testid="live" {as} {preset} class={klass}>content</HtmlElement>

<button data-testid="flip-svg-as" onclick={() => (svgAs = svgAs === 'g' ? 'circle' : 'g')}
	>svg as</button
>
<svg><SvgElement data-testid="svg-live" as={svgAs} /></svg>
