// One content model per component family, built from what the filesystem already knows.
//
// A family's parts, preset keys and prop tables used to be written out again in its docs page
// (`apiSections`), its `componentsSummary` and the search index. They are now read off the barrel,
// the shipped default preset and the generated `props.ts`, so the docs site, `/docs/**/llms.txt`
// and the MCP tools (`get-component-api`, `get-example`, `get-preset`) cannot disagree.
//
// Prose stays hand-written in `src/lib/components/<name>/docs.ts` (`metadata`, `examples`).

import type { ComponentDocMeta, PropDefinition } from '$docs/types';
import { presetCodeFor, presetKeysFor, presetRecordFor } from '$docs/preset-code';
import type { PresetEntryRecord } from '$ixirjs/ui/preset/types';

export interface FamilyPart {
	/** `Dialog.Close`, `Button`. */
	name: string;
	/** The preset key the part resolves, when it follows the `<family>.<part>` convention. */
	presetKey?: string | undefined;
	/** Empty when no `<family><Part>Props` table is generated for it. */
	props: PropDefinition[];
	/** Hand-written one-liner from `docs.ts` `partNotes`, for the page's Anatomy list. */
	note?: string | undefined;
}

export interface FamilyExample {
	file: string;
	title: string;
	description?: string;
}

export interface FamilyDoc {
	/** Directory name, e.g. `context-menu`. */
	slug: string;
	meta: ComponentDocMeta;
	parts: FamilyPart[];
	preset: { key: string; record: PresetEntryRecord }[];
	presetCode: string;
	examples: FamilyExample[];
}

interface DocsModule {
	metadata: ComponentDocMeta;
	examples?: readonly FamilyExample[];
	/** Part name -> what it is for. The part *list* comes from the barrel; only the prose is written. */
	partNotes?: Readonly<Record<string, string>>;
}

// Element is the one documented family under `kernel/`.
const docs = import.meta.glob<DocsModule>(
	['/src/lib/components/*/docs.ts', '/src/lib/kernel/element/docs.ts'],
	{ eager: true }
);
const barrels = import.meta.glob<Record<string, unknown>>(
	['/src/lib/components/*/index.ts', '/src/lib/kernel/element/index.ts'],
	{ eager: true }
);
const propTables = import.meta.glob<Record<string, PropDefinition[]>>(
	'/src/routes/docs/components/*/props.ts',
	{ eager: true }
);

const slugOf = (path: string) => path.split('/').at(-2)!;
const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const camel = (slug: string) => slug.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

const isNamespace = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && Symbol.toStringTag in value;

// Members that are state classes or strategies rather than parts a reader renders.
const NOT_A_PART = /(Bond|Strateg|Context)/;

const lowerFirst = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

interface Alias {
	name: string;
	value: unknown;
	tables: string[];
	keys: string[];
}

/**
 * Aliases of one component (`CloseButton` / `Close`, `Input` / `Control`) are one part: it keeps the
 * name that has a props table, then the one that has a note, then the first.
 */
function mergeAliases(
	aliases: Alias[],
	tables: Record<string, PropDefinition[]>,
	owned: ReadonlySet<string>,
	notes: Readonly<Record<string, string>>
): { part: FamilyPart; value: unknown; rank: number } {
	const pick =
		aliases.find((alias) => alias.tables.some((n) => n in tables)) ??
		aliases.find((alias) => alias.name in notes) ??
		aliases[0]!;
	const table = pick.tables.find((n) => n in tables);
	return {
		value: pick.value,
		rank: table ? Object.keys(tables).indexOf(table) : Infinity,
		part: {
			name: pick.name,
			presetKey: pick.keys.find((key) => owned.has(key)),
			props: table ? tables[table]! : [],
			note: aliases.map((alias) => notes[alias.name]).find(Boolean)
		}
	};
}

/** Every part of one family: the members of its namespaces plus components exported by name. */
function partsOf(
	slug: string,
	barrel: Record<string, unknown>,
	notes: Readonly<Record<string, string>>
) {
	const tables = propTables[`/src/routes/docs/components/${slug}/props.ts`] ?? {};
	const owned = new Set<string>(presetKeysFor(slug));
	const stem = camel(slug);
	const bare = slug.replace(/-/g, '');
	const seen = new Set<unknown>();
	const groups: Alias[][] = [];

	const collect = (
		members: [string, unknown][],
		alias: (name: string, value: unknown) => Alias
	) => {
		const byValue = new Map<unknown, Alias[]>();
		for (const [name, value] of members) {
			if (NOT_A_PART.test(name) || typeof value !== 'function' || seen.has(value)) continue;
			byValue.set(value, [...(byValue.get(value) ?? []), alias(name, value)]);
		}
		for (const [value, aliases] of byValue) {
			seen.add(value);
			groups.push(aliases);
		}
	};

	const entries = Object.entries(barrel);
	for (const [ns, members] of entries.filter(([, value]) => isNamespace(value))) {
		const heads = [
			kebab(ns),
			ns.toLowerCase(),
			kebab(ns).replace('-', '.'),
			`${slug}.${kebab(ns)}`
		];
		const own = lowerFirst(ns);
		collect(Object.entries(members as Record<string, unknown>), (member, value) => {
			const root = member === 'Root';
			return {
				name: `${ns}.${member}`,
				value,
				tables: root
					? [`${own}RootProps`, `${stem}RootProps`, `${own}Props`, `${stem}Props`]
					: [`${own}${member}Props`, `${stem}${member}Props`],
				keys: heads.flatMap((head) =>
					root
						? [head]
						: [`${head}.${kebab(member)}`, `${head}.${kebab(member).replace(/-button$/, '')}`]
				)
			};
		});
	}
	// Components exported by name rather than through a namespace (`Button`, `Accordion`,
	// `RadioGroup`) are parts when they have a props table.
	collect(
		entries.filter(([name]) => /^[A-Z]/.test(name) && !isNamespace(barrel[name])),
		(name, value) => {
			const dotted = kebab(name).replace('-', '.');
			return {
				name,
				value,
				tables: [`${lowerFirst(name)}Props`, `${lowerFirst(name)}RootProps`],
				keys: name.toLowerCase() === bare ? [slug] : [dotted, dotted.replace(/-button$/, '')]
			};
		}
	);

	const isRoot = (name: string) => name.toLowerCase().replace(/\.root$/, '') === bare;
	return groups
		.map((aliases) => mergeAliases(aliases, tables, owned, notes))
		.filter((entry) => entry.part.name.includes('.') || entry.part.props.length > 0)
		.sort(
			(a, b) =>
				Number(isRoot(b.part.name)) - Number(isRoot(a.part.name)) ||
				a.rank - b.rank ||
				a.part.name.localeCompare(b.part.name)
		);
}

const built = Object.entries(docs)
	.map(([path, mod]) => {
		const slug = slugOf(path);
		const barrel = barrels[path.replace(/docs\.ts$/, 'index.ts')] ?? {};
		return { path, slug, mod, parts: partsOf(slug, barrel, mod.partNotes ?? {}) };
	})
	.sort((a, b) => a.mod.metadata.componentTitle.localeCompare(b.mod.metadata.componentTitle));

// A popup family re-exports the popover's parts (`Select.Content`, `Combobox.Tail`): same component,
// so the prop table the owner generated is the table that part takes.
const tableOfComponent = new Map<unknown, PropDefinition[]>();
for (const { parts } of built) {
	for (const { part, value } of parts) {
		if (part.props.length > 0 && !tableOfComponent.has(value))
			tableOfComponent.set(value, part.props);
	}
}

/** Every documented family, keyed by directory slug and ordered by title. */
export const families: ReadonlyMap<string, FamilyDoc> = new Map(
	built.map(({ slug, mod, parts }): [string, FamilyDoc] => [
		slug,
		{
			slug,
			meta: mod.metadata,
			parts: parts.map(({ part, value }) =>
				part.props.length > 0 ? part : { ...part, props: tableOfComponent.get(value) ?? [] }
			),
			preset: presetKeysFor(slug).map((key) => ({ key, record: presetRecordFor(key) })),
			presetCode: mod.metadata.presetCode ?? presetCodeFor(slug) ?? '',
			examples: [...(mod.examples ?? [])]
		}
	])
);
