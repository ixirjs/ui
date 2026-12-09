<script lang="ts">
	import { DropdownMenu } from '@ixirjs/ui/components/dropdown-menu';
	import { Button } from '@ixirjs/ui/components/button';
	import { Settings, CircleUserRound, LogOut } from 'lucide-svelte';

	let toast = $state('');
</script>

<div class="flex flex-wrap items-center gap-4">
	<DropdownMenu.Root>
		<DropdownMenu.Trigger base={Button} variant="outline" class="gap-2">
			<CircleUserRound class="size-4" />
			<span>User Menu</span>
		</DropdownMenu.Trigger>
		<DropdownMenu.Content class="border-border bg-background min-w-44 rounded-lg border shadow-lg">
			<DropdownMenu.Item class="gap-2.5" onclick={() => (toast = 'Profile clicked')}>
				<CircleUserRound class="size-4" />
				<span class="flex-1">Profile</span>
				<kbd class="text-muted-foreground font-mono text-[10px]">⌘P</kbd>
			</DropdownMenu.Item>
			<DropdownMenu.Item class="gap-2.5" onclick={() => (toast = 'Settings clicked')}>
				<Settings class="size-4" />
				<span class="flex-1">Settings</span>
				<kbd class="text-muted-foreground font-mono text-[10px]">⌘,</kbd>
			</DropdownMenu.Item>
			<DropdownMenu.Divider />
			<DropdownMenu.Item class="gap-2.5 text-destructive" onclick={() => (toast = 'Logged out')}>
				<LogOut class="size-4" />
				<span class="flex-1">Log out</span>
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	<span class="text-muted-foreground text-xs" aria-live="polite">{toast}</span>
</div>
