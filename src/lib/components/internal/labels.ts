/**
 * A family's label lookup over its English defaults: the consumer's override when given, else the
 * default. A function-valued label (`filesSelected(count)`) comes back as the function to call.
 */
export function labelFrom<L extends object>(defaults: L) {
	return <K extends keyof L>(labels: Partial<L> | undefined, key: K): L[K] =>
		labels?.[key] ?? defaults[key];
}
