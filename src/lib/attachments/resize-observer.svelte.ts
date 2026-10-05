// Disconnects on cleanup. A no-op where ResizeObserver does not exist (SSR, old test envs).
export function resizeObserver(
	callback: ResizeObserverCallback,
	options?: ResizeObserverOptions | undefined
) {
	return (element: Element) => {
		if (typeof ResizeObserver === 'undefined') return () => {};
		const observer = new ResizeObserver(callback);
		observer.observe(element, options);

		return () => observer.disconnect();
	};
}
