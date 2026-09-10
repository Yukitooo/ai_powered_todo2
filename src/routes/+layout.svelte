<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { resolve } from '$app/paths';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="theme-color" content="#f7f7f2" />
	<meta
		name="description"
		content="A little space to focus. Turn what's on your mind into small, doable steps."
	/>
</svelte:head>

<div class="app-shell">
	<a href="#main-content" class="skip-link">Skip to content</a>
	<header class="site-header">
		<a class="wordmark" href={resolve('/')} aria-label="One thing — home">
			<span class="brand-symbol" aria-hidden="true">
				<svg viewBox="0 0 28 28" fill="none">
					<circle cx="14" cy="14" r="10.5" stroke="currentColor" stroke-width="1.5" />
					<path
						d="m9.5 14 3 3 6-6"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</span>
			one thing<span class="wordmark-dot">.</span>
		</a>
		<p class="header-note">A little progress, every day.</p>
	</header>

	{@render children()}
</div>
