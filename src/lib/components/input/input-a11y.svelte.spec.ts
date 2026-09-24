import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import FieldProbe from '$ixirjs/ui/test/components/input/input-field-a11y.test.svelte';
import PinLabelProbe from '$ixirjs/ui/test/components/input/input-pin-label.test.svelte';
import PresetsProbe from '$ixirjs/ui/test/components/input/input-presets.test.svelte';
import PinControl from './input-pin-control.svelte';
import FileControl from './input-file-control.svelte';
import PasswordControl from './input-password-control.svelte';
import NumberControl from './input-number-control.svelte';
import ColorControl from './color/color-control.svelte';
import TimeControl from './time/time-control.svelte';
import DateTimeControl from './time/datetime-control.svelte';
import DateControl from './time/date-control.svelte';

const q = <E extends Element = HTMLElement>(selector: string) =>
	document.querySelector<E>(selector)!;
const names = (selector: string) =>
	[...document.querySelectorAll(selector)].map((node) => node.getAttribute('aria-label'));

describe('Input.PinControl inside a Field — the real input carries the field a11y', () => {
	it('routes id and aria-* to the <input>, leaving the wrapper span bare', async () => {
		render(FieldProbe, { kind: 'pin' });
		await tick();

		const input = q<HTMLInputElement>('input[autocomplete="one-time-code"]');
		const wrapper = input.parentElement!;
		const label = q('[id^="field-label-"]');
		const helper = q('[id^="field-description-"]');

		expect(input.id).toMatch(/^field-control-/);
		expect(label.getAttribute('for')).toBe(input.id);
		expect(input.getAttribute('aria-labelledby')).toBe(label.id);
		expect(input.getAttribute('aria-describedby')).toBe(helper.id);
		expect(input.getAttribute('aria-invalid')).toBe('false');
		expect(input.required).toBe(true);
		// A label is associated, so no English default competes with it.
		expect(input.hasAttribute('aria-label')).toBe(false);

		expect(wrapper.tagName).toBe('SPAN');
		expect(wrapper.hasAttribute('id')).toBe(false);
		expect([...wrapper.attributes].some((a) => a.name.startsWith('aria-'))).toBe(false);
		expect(wrapper.getAttribute('data-testid')).toBe('probe-control');
	});

	it('names a bare pin with the default, or with `labels`', async () => {
		const { unmount } = render(PinControl, { value: '' });
		expect(q('input').getAttribute('aria-label')).toBe('One-time password');
		unmount();

		render(PinControl, { value: '', labels: { oneTimePassword: 'Code à usage unique' } });
		expect(q('input').getAttribute('aria-label')).toBe('Code à usage unique');
	});

	it('lets a <label for> name the pin instead of the default', async () => {
		render(PinLabelProbe);
		await tick();
		const input = q<HTMLInputElement>('#pin-probe');
		expect(input.hasAttribute('aria-label')).toBe(false);
		expect(input.labels?.[0]?.textContent).toBe('Verification code');
	});
});

describe('Input.FileControl — one focusable, named trigger', () => {
	it('keeps the native input out of the tab order and names the trigger through the field', async () => {
		render(FieldProbe, { kind: 'file' });
		await tick();

		const native = q<HTMLInputElement>('input[type="file"]');
		const trigger = q<HTMLButtonElement>('button');
		const label = q('[id^="field-label-"]');

		expect(native.tabIndex).toBe(-1);
		expect(native.hasAttribute('id')).toBe(false);
		expect(native.name).toBe('probe');
		expect(native.required).toBe(true);

		expect(trigger.id).toMatch(/^field-control-/);
		expect(label.getAttribute('for')).toBe(trigger.id);
		expect(trigger.getAttribute('aria-labelledby')).toBe(label.id);
	});

	it('renders the clear button beside the trigger, never inside it', async () => {
		render(FileControl, {
			files: [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')]
		});
		await tick();

		expect(document.querySelector('button button')).toBeNull();
		expect(names('button')).toEqual([null, 'Clear file selection']);
		expect(q('button').textContent).toContain('2 files selected');
	});

	it('takes its text from `labels`', async () => {
		const { unmount } = render(FileControl, { labels: { chooseFile: 'Choisir…' } });
		expect(q('button').textContent).toContain('Choisir…');
		unmount();

		render(FileControl, {
			files: [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')],
			labels: { clearFiles: 'Effacer', filesSelected: (n: number) => `${n} fichiers` }
		});
		await tick();
		expect(names('button')).toEqual([null, 'Effacer']);
		expect(q('button').textContent).toContain('2 fichiers');
	});
});

describe('Input controls — accessible text defaults and `labels`', () => {
	it('password toggle', async () => {
		const { unmount } = render(PasswordControl, {});
		expect(q('button').getAttribute('aria-label')).toBe('Show password');
		unmount();

		render(PasswordControl, { visible: true, labels: { hidePassword: 'Masquer' } });
		expect(q('button').getAttribute('aria-label')).toBe('Masquer');
	});

	it('number steppers', async () => {
		const { unmount } = render(NumberControl, {});
		expect(names('button')).toEqual(['Decrement', 'Increment']);
		unmount();

		render(NumberControl, { labels: { decrement: 'Moins', increment: 'Plus' } });
		expect(names('button')).toEqual(['Moins', 'Plus']);
	});

	it('color group', async () => {
		const { unmount } = render(ColorControl, { value: '#ff0000' });
		expect(q('[role="group"]').getAttribute('aria-label')).toBe('Color');
		unmount();

		render(ColorControl, { value: '#ff0000', labels: { color: 'Couleur' } });
		expect(q('[role="group"]').getAttribute('aria-label')).toBe('Couleur');
	});

	it('time group and segments get real names, with placeholders still visible', async () => {
		const { unmount } = render(TimeControl, { hourFormat: 12, withSeconds: true });
		expect(q('[role="group"]').getAttribute('aria-label')).toBe('Time');
		expect(names('[role="spinbutton"]')).toEqual(['Hours', 'Minutes', 'Seconds', 'AM/PM']);
		expect(q('[role="spinbutton"]').textContent).toBe('HH');
		unmount();

		render(TimeControl, {
			labels: { time: 'Heure', hours: 'Heures', minutes: 'Minutes', period: 'Période' }
		});
		expect(q('[role="group"]').getAttribute('aria-label')).toBe('Heure');
		expect(names('[role="spinbutton"]')).toEqual(['Heures', 'Minutes']);
	});

	it('date and datetime groups and segments', async () => {
		const { unmount } = render(DateTimeControl, { withSeconds: true });
		expect(q('[role="group"]').getAttribute('aria-label')).toBe('Date and time');
		expect(names('[role="spinbutton"]')).toEqual([
			'Month',
			'Day',
			'Year',
			'Hours',
			'Minutes',
			'Seconds'
		]);
		expect([...document.querySelectorAll('[role="spinbutton"]')].map((s) => s.textContent)).toEqual(
			['MM', 'DD', 'YYYY', 'HH', 'MM', 'SS']
		);
		unmount();

		render(DateControl, { labels: { date: 'Datum', month: 'Monat', day: 'Tag', year: 'Jahr' } });
		expect(q('[role="group"]').getAttribute('aria-label')).toBe('Datum');
		expect(names('[role="spinbutton"]')).toEqual(['Monat', 'Tag', 'Jahr']);
	});
});

describe('Input.Root — per-instance presets', () => {
	it('layers presets.root on the root and presets.placeholder on the placeholder', async () => {
		render(PresetsProbe);
		await tick();

		const root = q('[data-testid="root"]');
		expect(root.className).toContain('layer-root');
		expect(root.getAttribute('data-layer')).toBe('root');
		expect(q('[data-testid="placeholder"]').className).toContain('layer-placeholder');
	});
});
