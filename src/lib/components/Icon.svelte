<script lang="ts">
	type IconName =
		| 'arrow'
		| 'diagonal-arrow'
		| 'check'
		| 'plus'
		| 'close'
		| 'more'
		| 'edit'
		| 'refresh'
		| 'split'
		| 'trash';
	let { name, size = 18 }: { name: IconName; size?: number } = $props();

	const paths: Record<IconName, string> = {
		arrow: 'M4 12h15m-5-5 5 5-5 5',
		'diagonal-arrow': 'M6 18 18 6M6 6h12v12',
		check: 'm5 12 4 4L19 6',
		plus: 'M12 5v14M5 12h14',
		close: 'm6 6 12 12M6 18 18 6',
		more: 'M5 12h.01M12 12h.01M19 12h.01',
		edit: 'm15 5 4 4M4 20l4-1L20 7a2.12 2.12 0 0 0-3-3L5 16l-1 4Z',
		refresh: 'M20 7v5h-5M4 17v-5h5M6 7a7 7 0 0 1 11.5-2L20 8M4 16l2.5 3A7 7 0 0 0 18 17',
		split: 'M5 4v11a3 3 0 0 0 3 3h11M5 7h14m-3-3 3 3-3 3m0 5 3 3-3 3',
		trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7'
	};
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={name === 'more' ? 3 : 1.6}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path d={paths[name]} />
</svg>
