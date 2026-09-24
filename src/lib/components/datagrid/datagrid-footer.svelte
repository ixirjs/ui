<script
	lang="ts"
	generics="T = unknown, E extends HtmlElementTagName = 'div', B extends Base = Base"
>
	import { Kernel } from '$ixirjs/ui/kernel/kernel.svelte';
	import type { Base, BasePropsOf, HtmlElementTagName } from '$ixirjs/ui/authoring';
	import { DataGridContext, type DataGridBond } from './bond.svelte';

	import type { DatagridFooterProps } from './types';

	const props: DatagridFooterProps<T, E, B> & BasePropsOf<B> = $props();

	const bond = DataGridContext.getOrThrow(
		'DataGrid.Footer must be used within DataGrid.Root.'
	) as DataGridBond<T>;

	const el = Kernel.element(() => props, {
		preset: 'datagrid.footer',
		class: 'contents',
		state: bond,
		as: () => props.as,
		base: () => props.base,
		layer: () => bond.props.presets?.footer
	});
	const leaf = Kernel.render(el);
</script>

{@render leaf(el, props.children, { datagrid: bond })}
