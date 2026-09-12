<script lang="ts">
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';
	import { cleanGeneratedStep, isGeneratedStep } from '$lib/generated-step';
	import { errorStore } from '$lib/states/states.errorMessage.svelte';
	import { taskStore } from '$lib/states/states.subtasks.svelte';
	import { formatDuration } from '$lib/task-tree';
	import type { GeneratedStep, PlanFeasibility } from '$lib/types';

	type PendingPlan = {
		title: string;
		steps: GeneratedStep[];
		estimatedTotalMinutes: number;
		preferredMinutes: number;
	};

	let inputTask = $state('');
	let preferredMinutes = $state<number | undefined>();
	let isTimeTargetOpen = $state(false);
	let isLoading = $state(false);
	let pendingPlan = $state<PendingPlan | null>(null);
	let inputElement = $state<HTMLInputElement>();
	let timeInputElement = $state<HTMLInputElement>();
	let hasValidTime = $derived(
		preferredMinutes === undefined ||
			(typeof preferredMinutes === 'number' &&
				Number.isInteger(preferredMinutes) &&
				preferredMinutes > 0 &&
				preferredMinutes <= 480)
	);
	const suggestions = ['Tidy my space', 'Plan my week', 'Start a new habit'];

	function useSuggestion(suggestion: string) {
		inputTask = suggestion;
		inputElement?.focus();
	}

	function clearDecision() {
		pendingPlan = null;
		errorStore.clearErrorMessage();
	}

	async function openTimeTarget() {
		isTimeTargetOpen = true;
		await tick();
		timeInputElement?.focus();
	}

	function removeTimeTarget() {
		preferredMinutes = undefined;
		isTimeTargetOpen = false;
		clearDecision();
	}

	function toTasks(steps: GeneratedStep[]) {
		return steps.map((step) => ({
			id: crypto.randomUUID(),
			...cleanGeneratedStep(step),
			isChecked: false
		}));
	}

	async function requestPlan(
		title: string,
		minutes?: number
	): Promise<{
		steps: GeneratedStep[];
		estimatedTotalMinutes: number;
		feasibility: PlanFeasibility;
	}> {
		const response = await fetch('/api/breakdown', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ task: title, mode: 'initial', preferredMinutes: minutes })
		});
		const result = await response.json();
		const validFeasibilities: PlanFeasibility[] = ['unconstrained', 'fits', 'too_short'];

		if (
			!response.ok ||
			!Array.isArray(result.subtasks) ||
			!result.subtasks.length ||
			!result.subtasks.every(isGeneratedStep) ||
			typeof result.estimatedTotalMinutes !== 'number' ||
			!Number.isInteger(result.estimatedTotalMinutes) ||
			!validFeasibilities.includes(result.feasibility)
		) {
			throw new Error('Unable to create steps');
		}

		const steps = (result.subtasks as GeneratedStep[]).map(cleanGeneratedStep);
		const calculatedTotal = steps.reduce((total, step) => total + step.estimatedMinutes, 0);
		if (calculatedTotal !== result.estimatedTotalMinutes) {
			throw new Error('Invalid plan duration');
		}

		return {
			steps,
			estimatedTotalMinutes: calculatedTotal,
			feasibility: result.feasibility as PlanFeasibility
		};
	}

	async function handleBreakdown(event: SubmitEvent) {
		event.preventDefault();
		const title = inputTask.trim();
		if (!title || !hasValidTime || isLoading) return;

		isLoading = true;
		pendingPlan = null;
		errorStore.clearErrorMessage();

		try {
			const plan = await requestPlan(title, preferredMinutes);

			if (preferredMinutes !== undefined && plan.feasibility === 'too_short') {
				pendingPlan = {
					title,
					steps: plan.steps,
					estimatedTotalMinutes: plan.estimatedTotalMinutes,
					preferredMinutes
				};
			} else {
				taskStore.setTask(toTasks(plan.steps), title);
			}
		} catch {
			errorStore.setErrorMessage('We couldn’t find your steps just now. Give it another try.');
		} finally {
			isLoading = false;
		}
	}

	function useRealisticPlan() {
		if (!pendingPlan) return;
		taskStore.setTask(toTasks(pendingPlan.steps), pendingPlan.title);
		pendingPlan = null;
	}
</script>

<section class="task-composer" aria-labelledby="composer-label">
	<label id="composer-label" for="main-task" class="eyebrow composer-label"
		>WHAT DO YOU WANT TO DO?</label
	>
	<form class="composer-shell" onsubmit={handleBreakdown} aria-busy={isLoading}>
		<div class="composer-box">
			<div class="composer-form" class:is-loading={isLoading}>
				<input
					id="main-task"
					bind:this={inputElement}
					bind:value={inputTask}
					type="text"
					placeholder="Something you’d like to get done…"
					autocomplete="off"
					oninput={clearDecision}
					required
					disabled={isLoading}
				/>
				<button
					class="primary-button"
					type="submit"
					disabled={isLoading || !inputTask.trim() || !hasValidTime}
				>
					{#if isLoading}
						<span class="spinner" aria-hidden="true"></span>
						Finding steps
					{:else}
						Find my steps
						<Icon name="arrow" size={17} />
					{/if}
				</button>
			</div>

			{#if isTimeTargetOpen}
				<div class="time-target-row">
					<label for="preferred-time">Finish within</label>
					<input
						id="preferred-time"
						bind:this={timeInputElement}
						bind:value={preferredMinutes}
						type="number"
						min="1"
						max="480"
						step="1"
						inputmode="numeric"
						placeholder="20"
						oninput={clearDecision}
						disabled={isLoading}
						aria-invalid={!hasValidTime}
					/>
					<span>minutes</span>
					<button
						class="remove-time-target"
						type="button"
						onclick={removeTimeTarget}
						disabled={isLoading}
						aria-label="Remove time target"
						title="Remove time target"
					>
						<Icon name="close" size={14} />
					</button>
				</div>
			{:else}
				<button
					class="time-target-trigger"
					type="button"
					onclick={openTimeTarget}
					disabled={isLoading}
				>
					<Icon name="plus" size={13} /> Set a time target
				</button>
			{/if}
		</div>
	</form>

	{#if pendingPlan}
		<div class="time-check" role="status">
			<span class="eyebrow">TIME CHECK</span>
			<h3>Fastest realistic estimate: {formatDuration(pendingPlan.estimatedTotalMinutes)}.</h3>
			<p>
				Finishing this honestly won’t fit into {formatDuration(pendingPlan.preferredMinutes)}.
				Choose the realistic plan or change your preferred time.
			</p>
			<div class="time-check-actions">
				<button
					class="time-check-primary"
					type="button"
					onclick={useRealisticPlan}
					disabled={isLoading}
				>
					Use the {formatDuration(pendingPlan.estimatedTotalMinutes)} plan
				</button>
				<button type="button" onclick={() => timeInputElement?.focus()} disabled={isLoading}>
					Change my time
				</button>
			</div>
		</div>
	{/if}

	{#if isLoading}
		<p class="composer-hint" role="status">Making a little room for progress…</p>
	{:else if !pendingPlan && taskStore.tasks.length === 0}
		<div class="suggestions">
			<span>A place to start</span>
			{#each suggestions as suggestion (suggestion)}
				<button type="button" onclick={() => useSuggestion(suggestion)}>
					{suggestion}<Icon name="diagonal-arrow" size={12} />
				</button>
			{/each}
		</div>
	{:else if !pendingPlan}
		<p class="composer-hint composer-after-note">
			Something else on your mind? Start a new plan here.
		</p>
	{/if}

	{#if errorStore.errorState}
		<p class="form-error" role="alert">{errorStore.errorState}</p>
	{/if}
</section>
