<script lang="ts">
	import { tick } from 'svelte';
	import { taskStore } from '$lib/states/states.subtasks.svelte';
	import type { Tasks } from '$lib/types';
	import { isTaskComplete } from '$lib/task-tree';
	import Icon from './Icon.svelte';
	import TaskItem from './TaskItem.svelte';

	let { task }: { task: Tasks } = $props();
	let isEditing = $state(false);
	let draft = $state('');
	let isMenuOpen = $state(false);
	let pendingAction = $state<'regenerate' | 'expand' | null>(null);
	let errorMessage = $state('');
	let inputElement = $state<HTMLInputElement>();
	let menuElement = $state<HTMLDivElement>();
	let menuButton = $state<HTMLButtonElement>();
	let checkboxId = $derived('step-' + task.id);
	let menuId = $derived('actions-' + task.id);
	let children = $derived(task.children ?? []);
	let hasChildren = $derived(children.length > 0);
	let isComplete = $derived(isTaskComplete(task));
	let completedChildren = $derived(children.filter(isTaskComplete).length);

	async function startEditing() {
		isMenuOpen = false;
		draft = task.task;
		isEditing = true;
		await tick();
		inputElement?.focus();
		inputElement?.select();
	}

	function saveEdit() {
		const content = draft.trim();
		if (!content) return;
		taskStore.editTask(task.id, content);
		isEditing = false;
	}

	function handleOutsideClick(event: MouseEvent) {
		if (isMenuOpen && event.target instanceof Node && !menuElement?.contains(event.target)) {
			isMenuOpen = false;
		}
	}

	function handleEscape(event: KeyboardEvent) {
		if (event.key === 'Escape' && isMenuOpen) {
			isMenuOpen = false;
			menuButton?.focus();
		}
	}

	async function runTaskAction(mode: 'regenerate' | 'expand') {
		if (pendingAction || (mode === 'expand' && hasChildren)) return;
		const taskId = task.id;
		isMenuOpen = false;
		pendingAction = mode;
		errorMessage = '';

		try {
			const response = await fetch('/api/breakdown', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ task: task.task, mode })
			});
			const result = await response.json();

			if (
				!response.ok ||
				!Array.isArray(result.subtasks) ||
				!result.subtasks.length ||
				!result.subtasks.every(
					(content: unknown) => typeof content === 'string' && content.trim()
				) ||
				(mode === 'regenerate' && result.subtasks.length !== 1)
			) {
				throw new Error('Unable to update step');
			}

			if (mode === 'regenerate') {
				taskStore.editTask(taskId, result.subtasks[0].trim());
			} else {
				taskStore.addSubtasks(
					taskId,
					result.subtasks.map((content: string) => content.trim())
				);
			}
		} catch {
			errorMessage = 'That step couldn’t be updated. Please try again.';
		} finally {
			pendingAction = null;
		}
	}
</script>

<svelte:window onclick={handleOutsideClick} onkeydown={handleEscape} />

<li
	class="task-item"
	class:is-checked={isComplete}
	class:has-children={hasChildren}
	class:menu-open={isMenuOpen}
	class:is-pending={pendingAction !== null}
>
	<div class="task-row">
		<div class="check-control">
			<input
				id={checkboxId}
				type="checkbox"
				checked={isComplete}
				disabled={hasChildren}
				aria-label={hasChildren
					? task.task + ' — completed automatically from subtasks'
					: 'Mark ' + task.task + ' as ' + (isComplete ? 'incomplete' : 'complete')}
				title={hasChildren ? 'Complete all subtasks to finish this step' : undefined}
				onchange={(event) => taskStore.setChecked(task.id, event.currentTarget.checked)}
			/>
			<span class="check-visual" aria-hidden="true"><Icon name="check" size={13} /></span>
		</div>

		{#if isEditing}
			<form
				class="edit-step-form"
				onsubmit={(event) => {
					event.preventDefault();
					saveEdit();
				}}
			>
				<input
					bind:this={inputElement}
					bind:value={draft}
					type="text"
					aria-label="Edit step"
					onkeydown={(event) => {
						if (event.key === 'Escape') isEditing = false;
					}}
					required
				/>
				<button
					class="icon-button save-edit"
					type="submit"
					disabled={!draft.trim()}
					aria-label="Save changes"
					title="Save"
				>
					<Icon name="check" size={17} />
				</button>
				<button
					class="icon-button"
					type="button"
					onclick={() => (isEditing = false)}
					aria-label="Cancel editing"
					title="Cancel"
				>
					<Icon name="close" size={16} />
				</button>
			</form>
		{:else}
			<label class="task-text" for={checkboxId}>{task.task}</label>
			<div class="task-menu-container" bind:this={menuElement}>
				<button
					bind:this={menuButton}
					class="icon-button more-button"
					type="button"
					aria-label={'Actions for ' + task.task}
					aria-expanded={isMenuOpen}
					aria-controls={menuId}
					onclick={() => (isMenuOpen = !isMenuOpen)}
					title="Step options"
				>
					<Icon name="more" />
				</button>
				{#if isMenuOpen}
					<div class="task-menu" id={menuId}>
						<button type="button" onclick={startEditing} disabled={pendingAction !== null}>
							<Icon name="edit" size={16} /> Edit step
						</button>
						<button
							type="button"
							onclick={() => runTaskAction('regenerate')}
							disabled={pendingAction !== null}
						>
							<Icon name="refresh" size={16} /> Regenerate step
						</button>
						<button
							type="button"
							onclick={() => runTaskAction('expand')}
							disabled={pendingAction !== null || hasChildren}
							title={hasChildren ? 'Break down one of the subtasks for smaller steps' : undefined}
						>
							<Icon name="split" size={16} /> Break down further
						</button>
						<div class="menu-divider"></div>
						<button
							class="delete-action"
							type="button"
							onclick={() => taskStore.deleteTask(task.id)}
						>
							<Icon name="trash" size={16} /> Delete step
						</button>
					</div>
				{/if}
			</div>
		{/if}
	</div>

	{#if pendingAction}
		<p class="step-status" role="status">
			<span class="spinner" aria-hidden="true"></span>
			{pendingAction === 'expand'
				? 'Finding a few smaller steps…'
				: 'Finding another way to put it…'}
		</p>
	{/if}
	{#if errorMessage}
		<p class="step-error" role="alert">{errorMessage}</p>
	{/if}

	{#if hasChildren}
		<div class="subtask-group">
			<div class="subtask-progress">
				<span class="subtask-progress-label">Smaller steps</span>
				<span class="subtask-progress-count" aria-live="polite"
					>{completedChildren} of {children.length} done</span
				>
				<progress
					class="progress-track"
					value={completedChildren}
					max={children.length}
					aria-label={'Subtask completion for ' + task.task}
				>
					{completedChildren} of {children.length}
				</progress>
			</div>
			<ul class="subtask-items" aria-label={'Subtasks for ' + task.task}>
				{#each children as child (child.id)}
					<TaskItem task={child} />
				{/each}
			</ul>
		</div>
	{/if}
</li>
