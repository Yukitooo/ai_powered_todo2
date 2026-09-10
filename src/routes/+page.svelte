<script lang="ts">
	import { onMount } from 'svelte';
	import TaskInput from '$lib/components/TaskInput.svelte';
	import TaskList from '$lib/components/TaskList.svelte';

	let today = $state('');

	onMount(() => {
		today = new Intl.DateTimeFormat('en', {
			weekday: 'long',
			month: 'long',
			day: 'numeric'
		}).format(new Date());
	});
</script>

<svelte:head>
	<title>One thing — A little space to focus</title>
</svelte:head>

<main id="main-content" class="workspace">
	<section class="intro" aria-labelledby="page-title">
		<div class="intro-eyebrow">
			<span class="eyebrow"><span class="status-dot"></span> A LITTLE SPACE TO FOCUS</span>
			<span class="today">{today}</span>
		</div>
		<h1 id="page-title">One thing at a <em>time.</em></h1>
		<p class="intro-description">You don’t have to do it all. Just take the next small step.</p>
	</section>

	<TaskInput />
	<TaskList />

	<aside class="gentle-note">
		<span class="little-line" aria-hidden="true"></span>
		<p>A smaller step is still a step.</p>
		<span class="little-line" aria-hidden="true"></span>
	</aside>
</main>
