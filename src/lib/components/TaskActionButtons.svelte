<script lang="ts">
	import { tick } from 'svelte';
	import { taskStore } from '$lib/states/states.subtasks.svelte';
	import Icon from './Icon.svelte';

	let isAdding = $state(false);
	let customTask = $state('');
	let inputElement = $state<HTMLInputElement>();

	async function startAdding() {
		isAdding = true;
		await tick();
		inputElement?.focus();
	}

	function cancelAdding() {
		isAdding = false;
		customTask = '';
	}

	function addCustomTask(event: SubmitEvent) {
		event.preventDefault();
		const content = customTask.trim();
		if (!content) return;

		taskStore.addTask({
			id: crypto.randomUUID(),
			task: content,
			isChecked: false
		});
		customTask = '';
		inputElement?.focus();
	}
</script>

<div class="plan-actions">
	{#if isAdding}
		<form class="add-step-form" onsubmit={addCustomTask}>
			<Icon name="plus" size={17} />
			<input
				bind:this={inputElement}
				bind:value={customTask}
				type="text"
				aria-label="Your new step"
				placeholder="One small thing to do…"
				onkeydown={(event) => {
					if (event.key === 'Escape') cancelAdding();
				}}
				required
			/>
			<button class="text-button" type="submit" disabled={!customTask.trim()}>Add</button>
			<button
				class="icon-button"
				type="button"
				onclick={cancelAdding}
				aria-label="Cancel adding a step"
				title="Cancel"
			>
				<Icon name="close" size={16} />
			</button>
		</form>
	{:else}
		<button type="button" class="add-step-button" onclick={startAdding}>
			<Icon name="plus" size={17} /> Add your own step
		</button>
	{/if}
</div>
