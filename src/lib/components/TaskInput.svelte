<script lang="ts">
	import Icon from './Icon.svelte';
	import { errorStore } from '$lib/states/states.errorMessage.svelte';
	import { taskStore } from '$lib/states/states.subtasks.svelte';

	let inputTask = $state('');
	let isLoading = $state(false);
	let inputElement = $state<HTMLInputElement>();
	const suggestions = ['Tidy my space', 'Plan my week', 'Start a new habit'];

	function useSuggestion(suggestion: string) {
		inputTask = suggestion;
		inputElement?.focus();
	}

	async function handleBreakdown(event: SubmitEvent) {
		event.preventDefault();
		const title = inputTask.trim();
		if (!title || isLoading) return;

		isLoading = true;
		errorStore.clearErrorMessage();

		try {
			const response = await fetch('/api/breakdown', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ task: title, mode: 'initial' })
			});
			const result = await response.json();

			if (
				!response.ok ||
				!Array.isArray(result.subtasks) ||
				!result.subtasks.length ||
				!result.subtasks.every((content: unknown) => typeof content === 'string' && content.trim())
			) {
				throw new Error('Unable to create steps');
			}

			taskStore.setTask(
				result.subtasks.map((content: string) => ({
					id: crypto.randomUUID(),
					task: content.trim(),
					isChecked: false
				})),
				title
			);
		} catch {
			errorStore.setErrorMessage('We couldn’t find your steps just now. Give it another try.');
		} finally {
			isLoading = false;
		}
	}
</script>

<section class="task-composer" aria-labelledby="composer-label">
	<label id="composer-label" for="main-task" class="eyebrow composer-label"
		>WHAT’S ON YOUR MIND?</label
	>
	<form
		class="composer-form"
		class:is-loading={isLoading}
		onsubmit={handleBreakdown}
		aria-busy={isLoading}
	>
		<input
			id="main-task"
			bind:this={inputElement}
			bind:value={inputTask}
			type="text"
			placeholder="Something you’d like to get done…"
			autocomplete="off"
			required
			disabled={isLoading}
		/>
		<button class="primary-button" type="submit" disabled={isLoading || !inputTask.trim()}>
			{#if isLoading}
				<span class="spinner" aria-hidden="true"></span>
				Finding steps
			{:else}
				Find my steps
				<Icon name="arrow" size={17} />
			{/if}
		</button>
	</form>

	{#if isLoading}
		<p class="composer-hint" role="status">Making a little room for progress…</p>
	{:else if taskStore.tasks.length === 0}
		<div class="suggestions">
			<span>A place to start</span>
			{#each suggestions as suggestion (suggestion)}
				<button type="button" onclick={() => useSuggestion(suggestion)}>
					{suggestion}<Icon name="diagonal-arrow" size={12} />
				</button>
			{/each}
		</div>
	{:else}
		<p class="composer-hint">Something else on your mind? Start a new plan here.</p>
	{/if}

	{#if errorStore.errorState}
		<p class="form-error" role="alert">{errorStore.errorState}</p>
	{/if}
</section>
