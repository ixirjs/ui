import { describe, expect, it } from 'vitest';
import { families } from './model';
import { DEPRECATED_PRESET_KEYS, presetKeysFor } from './preset-code';

// The model is read off the filesystem, so these are the checks a hand-kept list would have needed:
// that nothing on disk is missing from it and nothing in it points at nothing.

const pages = import.meta.glob('/src/routes/docs/components/*/content.svelte');
const exampleFiles = import.meta.glob([
	'/src/lib/components/*/examples/*.svelte',
	'/src/lib/kernel/element/examples/*.svelte'
]);
const docs = import.meta.glob<{ partNotes?: Record<string, string> }>(
	['/src/lib/components/*/docs.ts', '/src/lib/kernel/element/docs.ts'],
	{ eager: true }
);
const barrels = import.meta.glob<Record<string, unknown>>(
	['/src/lib/components/*/index.ts', '/src/lib/kernel/element/index.ts'],
	{ eager: true }
);

const slugOf = (path: string) => path.split('/').at(-2)!;

// Parts the barrel exports that have no generated prop table. `props.ts` is generated from each
// family's `types.ts`, so a part is listed here until its props type exists; a new entry means a
// part shipped undocumented, and a fixed one fails below until it is removed.
const UNTABLED_PARTS = new Set<string>([
	'calendar: Calendar.Body',
	'calendar: Calendar.Header',
	'calendar: Calendar.WeekDay',
	'combobox: Combobox.Placeholder',
	'date-picker: DatePicker.Trigger',
	'drawer: Drawer.Backdrop',
	'drawer: Drawer.Content',
	'drawer: Drawer.Description',
	'drawer: Drawer.Footer',
	'drawer: Drawer.Header',
	'drawer: Drawer.Root',
	'drawer: Drawer.Title',
	'input: Input.ColorSwatch',
	'input: Input.Icon',
	'input: Input.Placeholder',
	'popover-dialog: PopoverDialog.Dialog',
	'select: Select.Placeholder'
]);

// Preset keys a family owns that no part of its namespace resolves by the `<family>.<part>`
// convention: layers over another part's base, or keys read by a nested family.
const UNMAPPED_KEYS = new Set<string>([
	'calendar: calendar.weekday',
	'card: card.content',
	'checkbox: checkbox.checkmark',
	'checkbox: checkbox.indeterminate',
	'combobox: combobox.value',
	'date-picker: datepicker.header',
	'date-picker: datepicker.months',
	'date-picker: datepicker.years',
	'input: input.color',
	'input: input.currency',
	'input: input.date',
	'input: input.datetime',
	'input: input.email',
	'input: input.file',
	'input: input.location',
	'input: input.number',
	'input: input.otp',
	'input: input.password',
	'input: input.phone',
	'input: input.text',
	'input: input.time',
	'input: input.url',
	'list: list.root',
	'portal: portal',
	'progress: progress.circular.fill',
	'progress: progress.circular.track',
	'progress: progress.linear.fill',
	'progress: progress.linear.track',
	'select: select.value',
	'slider: slider.fill',
	'slider: slider.thumb',
	'slider: slider.track',
	'stack: stack.root',
	'switch: switch.thumb'
]);

describe('docs model', () => {
	it('has a family for every bespoke component page', () => {
		// A family needs no page of its own (the generic one reads the model); a page needs a family.
		for (const slug of Object.keys(pages).map(slugOf)) expect(families.has(slug), slug).toBe(true);
		expect(families.size).toBeGreaterThan(45);
	});

	it('lists exactly the example files on disk, in a typed array', () => {
		for (const [slug, family] of families) {
			const onDisk = Object.keys(exampleFiles)
				.filter((path) => slugOf(path.replace(/\/[^/]+$/, '')) === slug)
				.map((path) => path.split('/').at(-1)!)
				.sort();
			expect(family.examples.map((e) => e.file).sort(), slug).toEqual(onDisk);
			for (const example of family.examples) {
				expect(example.title, `${slug}/${example.file}`).toBeTruthy();
			}
		}
	});

	it('maps every owned preset key to a part, or names it as an exception', () => {
		const unmapped: string[] = [];
		for (const [slug, family] of families) {
			const mapped = new Set(family.parts.map((part) => part.presetKey));
			for (const key of presetKeysFor(slug)) {
				expect(DEPRECATED_PRESET_KEYS.has(key as never)).toBe(false);
				if (!mapped.has(key)) unmapped.push(`${slug}: ${key}`);
			}
		}
		expect(unmapped.filter((entry) => !UNMAPPED_KEYS.has(entry))).toEqual([]);
		expect([...UNMAPPED_KEYS].filter((entry) => !unmapped.includes(entry))).toEqual([]);
	});

	it('gives every part a props table, or names it as an exception', () => {
		const untabled = [...families.values()].flatMap((family) =>
			family.parts
				.filter((part) => part.props.length === 0)
				.map((part) => `${family.slug}: ${part.name}`)
		);
		expect(untabled.filter((entry) => !UNTABLED_PARTS.has(entry))).toEqual([]);
		expect([...UNTABLED_PARTS].filter((entry) => !untabled.includes(entry))).toEqual([]);
		for (const family of families.values()) {
			expect(family.parts.length, family.slug).toBeGreaterThan(0);
		}
	});

	it('writes every part note against an export of the barrel', () => {
		const stale: string[] = [];
		for (const [path, mod] of Object.entries(docs)) {
			const slug = slugOf(path);
			const barrel = barrels[path.replace(/docs\.ts$/, 'index.ts')] ?? {};
			const exported = new Set(
				Object.entries(barrel).flatMap(([name, value]) =>
					typeof value === 'object' && value !== null && Symbol.toStringTag in value
						? Object.keys(value).map((member) => `${name}.${member}`)
						: [name]
				)
			);
			for (const name of Object.keys(mod.partNotes ?? {})) {
				if (!exported.has(name)) stale.push(`${slug}: ${name}`);
			}
		}
		expect(stale).toEqual([]);
	});
});
