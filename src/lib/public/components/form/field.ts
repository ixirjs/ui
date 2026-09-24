export { Field } from '$ixirjs/ui/components/form/field';
export type {
	FieldChildren,
	FieldControlChangeDetails,
	FieldControlProps,
	FieldHelperTextProps,
	FieldLabelProps,
	FieldRootProps,
	FieldSnippetProps,
	FieldTextProps
} from '$ixirjs/ui/components/form/types';

// The parts by name, beside the namespace. `<Field.Root>` is a member expression — a DYNAMIC
// component with a fragment boundary per part (`bench:vs-shadcn`, 2026-08-27). Use these where one
// part renders many times.
export {
	FieldRoot,
	FieldLabel,
	FieldControl,
	FieldHelperText,
	FieldError
} from '$ixirjs/ui/components/form/field';
