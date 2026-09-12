import type { GeneratedStep, Tasks } from './types';

// Only leaves are checked manually. A parent's completion comes from its children.
export function isTaskComplete(task: Tasks): boolean {
	return task.children?.length ? task.children.every(isTaskComplete) : task.isChecked;
}

export function findTask(tasks: Tasks[], id: Tasks['id']): Tasks | undefined {
	for (const task of tasks) {
		if (task.id === id) return task;
		const child = task.children && findTask(task.children, id);
		if (child) return child;
	}
}

export function setTaskChecked(tasks: Tasks[], id: Tasks['id'], checked: boolean): void {
	const task = findTask(tasks, id);
	if (task && !task.children?.length) task.isChecked = checked;
}

export function attachSubtasks(tasks: Tasks[], id: Tasks['id'], steps: GeneratedStep[]): void {
	const task = findTask(tasks, id);
	// Ignore stale responses and never overwrite an existing breakdown.
	if (!task || task.children?.length || !steps.length) return;
	task.children = steps.map((step) => ({
		id: crypto.randomUUID(),
		task: step.task,
		estimatedMinutes: step.estimatedMinutes,
		isChecked: false
	}));
	task.isChecked = false;
}

// A broken-down task gets its duration from its leaves so time is never counted twice.
export function getTaskMinutes(task: Tasks): number {
	return task.children?.length
		? task.children.reduce((total, child) => total + getTaskMinutes(child), 0)
		: task.estimatedMinutes;
}

export function getRemainingMinutes(task: Tasks): number {
	if (isTaskComplete(task)) return 0;
	return task.children?.length
		? task.children.reduce((total, child) => total + getRemainingMinutes(child), 0)
		: task.estimatedMinutes;
}

export function getPlanMinutes(tasks: Tasks[]): number {
	return tasks.reduce((total, task) => total + getTaskMinutes(task), 0);
}

export function getPlanRemainingMinutes(tasks: Tasks[]): number {
	return tasks.reduce((total, task) => total + getRemainingMinutes(task), 0);
}

export function formatDuration(minutes: number): string {
	const roundedMinutes = Math.max(0, Math.round(minutes));
	if (roundedMinutes < 60) return `${roundedMinutes} min`;

	const hours = Math.floor(roundedMinutes / 60);
	const remainder = roundedMinutes % 60;
	return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

export function removeTask(tasks: Tasks[], id: Tasks['id']): boolean {
	const index = tasks.findIndex((task) => task.id === id);
	if (index !== -1) {
		tasks.splice(index, 1);
		return true;
	}
	for (const task of tasks) {
		if (task.children && removeTask(task.children, id)) {
			if (task.children.length === 0) {
				delete task.children;
				task.isChecked = false;
			}
			return true;
		}
	}
	return false;
}
