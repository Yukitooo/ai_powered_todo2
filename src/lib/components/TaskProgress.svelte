<script lang="ts">
	interface Props {
		doneCount: number;
		totalCount: number;
	}

	let { doneCount, totalCount }: Props = $props();
	let percentage = $derived(totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0);
</script>

<div class="plan-progress" class:is-complete={percentage === 100}>
	<div class="progress-caption" aria-live="polite">
		<span
			>{percentage === 100
				? 'All done. Nicely done.'
				: doneCount === 0
					? 'Every beginning counts.'
					: 'Look at you, making progress.'}</span
		>
		<span class="progress-fraction">{percentage}% complete</span>
	</div>
	<progress class="progress-track" value={doneCount} max={totalCount} aria-label="Plan completion">
		{percentage}%
	</progress>
</div>
