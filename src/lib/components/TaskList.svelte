<script lang="ts">
	import { taskStore } from '$lib/states/states.subtasks.svelte';
	import { formatDuration, getPlanRemainingMinutes, isTaskComplete } from '$lib/task-tree';
	import TaskItem from './TaskItem.svelte';
	import TaskProgress from './TaskProgress.svelte';
	import ActionButtons from './TaskActionButtons.svelte';
	import Icon from './Icon.svelte';

	let doneCount = $derived(taskStore.tasks.filter(isTaskComplete).length);
	let totalCount = $derived(taskStore.tasks.length);
	let allDone = $derived(totalCount > 0 && doneCount === totalCount);
	let remainingMinutes = $derived(getPlanRemainingMinutes(taskStore.tasks));
	let showTimes = $state(true);
</script>

<section class="plan-section" aria-labelledby="plan-heading">
	<div class="section-caption">
		<span class="eyebrow">YOUR PLAN</span>
	</div>

	<div class="plan-sheet" class:plan-complete={allDone}>
		{#if totalCount === 0}
			<div class="empty-plan">
				<svg class="empty-illustration" viewBox="0 0 100 84" fill="none" aria-hidden="true">
					<rect
						x="20"
						y="8"
						width="59"
						height="70"
						rx="5"
						fill="#eeefe6"
						transform="rotate(-9 20 8)"
					/>
					<rect x="23" y="4" width="59" height="70" rx="5" fill="#fffefa" stroke="#d6d9ca" />
					<circle cx="37" cy="23" r="5" fill="#e2e8db" />
					<path
						d="m34.5 23 1.7 1.7 3.2-3.5"
						stroke="#617651"
						stroke-width="1.2"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					<path
						d="M50 23h19M50 39h14M50 55h17"
						stroke="#c1c7b7"
						stroke-width="2"
						stroke-linecap="round"
					/>
					<circle cx="37" cy="39" r="4.5" stroke="#d6d9ca" />
					<circle cx="37" cy="55" r="4.5" stroke="#d6d9ca" />
					<path
						d="m77 66 5 4 8-11"
						stroke="#617651"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
				<h2 id="plan-heading">A clear page. A fresh start.</h2>
				<p>Put a thought into words above.<br />We’ll help you turn it into something doable.</p>
			</div>
		{:else}
			<header class="plan-header">
				<div>
					<h2 id="plan-heading">{taskStore.title || 'A little progress'}</h2>
					<p>
						{#if allDone}
							You did it. Take a moment to enjoy that.
						{:else}
							{totalCount} small {totalCount === 1 ? 'step' : 'steps'}{showTimes
								? ` · About ${formatDuration(remainingMinutes)} left`
								: '. Go at your own pace.'}
						{/if}
					</p>
				</div>
				<div class="plan-header-tools">
					<label class="time-visibility-toggle">
						<span>Show times</span>
						<input bind:checked={showTimes} type="checkbox" />
						<span class="toggle-track" aria-hidden="true"><span></span></span>
					</label>
					<span
						class="plan-count"
						class:all-done={allDone}
						aria-label={doneCount + ' of ' + totalCount + ' steps complete'}
					>
						{#if allDone}<Icon name="check" size={14} />{/if}
						{doneCount}<span>/</span>{totalCount}
					</span>
				</div>
			</header>

			<ul class="task-items" aria-label="Plan steps">
				{#each taskStore.tasks as task (task.id)}
					<TaskItem {task} {showTimes} />
				{/each}
			</ul>
		{/if}

		<ActionButtons />

		{#if totalCount > 0}
			<TaskProgress {doneCount} {totalCount} />
		{/if}
	</div>
</section>
