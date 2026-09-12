<script lang="ts">
	import { tick } from 'svelte';
	import { taskStore } from '$lib/states/states.subtasks.svelte';
	import Icon from './Icon.svelte';

	let isAdding = $state(false);
	let customTask = $state('');
	let customMinutes = $state<number | undefined>(10);
	let inputElement = $state<HTMLInputElement>();
	let canAdd = $derived(
		customTask.trim().length > 0 &&
			typeof customMinutes === 'number' &&
			Number.isInteger(customMinutes) &&
			customMinutes > 0 &&
			customMinutes <= 480
	);

	async function startAdding() {
		isAdding = true;
		await tick();
		inputElement?.focus();
	}

	function cancelAdding() {
		isAdding = false;
		customTask = '';
		customMinutes = 10;
	}

	function addCustomTask(event: SubmitEvent) {
		event.preventDefault();
		const content = customTask.trim();
		if (!content || !canAdd || typeof customMinutes !== 'number') return;

		taskStore.addTask({
			id: crypto.randomUUID(),
			task: content,
			estimatedMinutes: customMinutes,
			isChecked: false
		});
		customTask = '';
		customMinutes = 10;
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
			<label class="add-step-duration">
				<span class="sr-only">Estimated minutes</span>
				<input
					bind:value={customMinutes}
					type="number"
					min="1"
					max="480"
					step="1"
					aria-label="Estimated minutes"
					required
				/>
				<span>min</span>
			</label>
			<button class="text-button" type="submit" disabled={!canAdd}>Add</button>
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
