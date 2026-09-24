import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import StepperAtomProbe from '$ixirjs/ui/test/components/stepper/stepper-atom-probe.test.svelte';

// `Step.Body` registers its content with the parent `Stepper` bond so `Stepper.Content` can render
// it. That registration used to live only inside `$effect`, which never runs during SSR — the
// active step's content rendered empty until hydration. See step-body.svelte.
describe('Stepper — SSR content coverage', () => {
	it("renders the active step's body during SSR, not only after hydration", () => {
		const { body } = render(StepperAtomProbe);
		expect(body).toContain('<span>Body</span>');
		// The body's own attributes, class included, land on `Stepper.Content`'s element.
		expect(body).toMatch(/class="[^"]*probe-step-body/);
	});
});
