<script lang="ts">
	import { Form, Field } from '@ixirjs/ui/components/form';
	import { Input } from '@ixirjs/ui/components/input';
	import { Button } from '@ixirjs/ui/components/button';

	let name = $state('');
	let email = $state('');
</script>

<div class="w-80">
	<Form class="flex flex-col gap-4" onsubmit={(e) => e.preventDefault()}>
		<Field.Root name="name">
			<Field.Label>Name</Field.Label>
			<Input.Root>
				<Field.Control base={Input.Control} bind:value={name} placeholder="Enter your name" />
			</Input.Root>
		</Field.Root>

		<Field.Root name="email">
			<Field.Label>Email</Field.Label>
			<Input.Root>
				<Field.Control
					base={Input.Control}
					bind:value={email}
					type="email"
					placeholder="Enter your email"
				/>
			</Input.Root>
		</Field.Root>

		<Button type="submit">Submit</Button>
	</Form>
</div>
