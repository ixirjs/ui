export {
	Form,
	Field,
	defineSchema,
	errorRecordSource,
	standardSchemaSource,
	superformsSource,
	isStandardSchema
} from '$ixirjs/ui/components/form';
export type {
	ErrorRecord,
	FieldStateProps,
	ReadableLike,
	StandardSchemaV1,
	SuperFormLike,
	ValidationError,
	ValidationMode,
	ValidationResult,
	ValidationSource,
	ValidationTrigger
} from '$ixirjs/ui/components/form';
export type * from '$ixirjs/ui/components/form/types';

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
