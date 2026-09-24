// Canonical re-parent primitive, shared by the portal family (Teleport, PortalSurface) and the
// Kernel attachment surface (attachments/portal). It lives in `utils` — the bottom layer — so
// infrastructure never imports a family folder (the C5 arrow this relocation uncrossed on
// 2026-09-21; the public `components/portal` barrel still re-exports it unchanged:
// docs/architecture/portal.md §L0).
//
// A bare synchronous move: re-parent `node` into `target`, return a cleanup that removes it.
// Masking it (opacity/visibility) is the caller's transition's job.
export function port(
	node: HTMLElement,
	target: HTMLElement | undefined = arguments.length < 2 ? document.body : undefined
) {
	// No target: inert cleanup, not a throw — the target can flip to undefined mid-life
	// (sink unmounting) and must not throw during the re-run/unmount race.
	if (!target) {
		return () => {};
	}

	if (node.parentElement !== target) {
		target.appendChild(node);
	}

	return () => {
		node.remove();
	};
}
