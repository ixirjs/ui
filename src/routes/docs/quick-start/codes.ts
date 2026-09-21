// The quick start is deliberately short: install, two files, a Button, then a compound component.
// The full token palette and custom-preset authoring live in `@ixirjs/ui/styles/root.css` and the
// theming guide — a fresh app should not need to read either before its first component works.

export const layoutCode = `<script lang="ts">
  import '@ixirjs/ui/styles/root.css'; // The design-token palette (light + dark) ships here.
  import '../app.css'; // Tailwind + the @source directive — and where you override tokens.
  import { defaultPreset, setPreset } from '@ixirjs/ui/preset';

  // The starter theme. Extend or replace it per component — see Theming with presets.
  setPreset(defaultPreset);

  let { children } = $props();
</script>

{@render children?.()}`;

// The palette lives in root.css, so app.css only needs to wire Tailwind to the library's classes.
export const appCssCode = `/* src/app.css */
@import 'tailwindcss';
@source './../node_modules/@ixirjs/ui/**/*.{js,ts,svelte}';

/* Override any token here — the full list is in @ixirjs/ui/styles/root.css:
   --background, --foreground, --primary, --ring, … */
:root {
  --radius: 0.625rem;
}`;

export const firstComponentCode = `<script lang="ts">
  import { Button } from '@ixirjs/ui';

  let count = $state(0);
</script>

<div class="flex items-center gap-4 p-8">
  <Button onclick={() => count++}>
    Clicked {count} {count === 1 ? 'time' : 'times'}
  </Button>

  <Button variant="outline" onclick={() => (count = 0)}>
    Reset
  </Button>
</div>`;

// The second beat — a compound component, to see the patterns before styling anything.
export const dialogCode = `<script lang="ts">
  import { Dialog, Button } from '@ixirjs/ui';

  let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Open dialog</Button>

<Dialog.Root bind:open>
  {#snippet children({ dialog })}
    <Dialog.Content>
      <Dialog.Header>
        <h2 class="text-lg font-semibold">Edit profile</h2>
        <Dialog.CloseButton class="ml-auto" />
      </Dialog.Header>
      <Dialog.Body>
        <p class="text-muted-foreground text-sm">
          Make changes to your profile here. Click save when you're done.
        </p>
      </Dialog.Body>
      <Dialog.Footer class="flex justify-end gap-2">
        <Button variant="outline" onclick={() => dialog.close()}>Cancel</Button>
        <Button onclick={() => dialog.close()}>Save changes</Button>
      </Dialog.Footer>
    </Dialog.Content>
  {/snippet}
</Dialog.Root>`;
