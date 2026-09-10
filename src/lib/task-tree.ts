import type { Tasks } from './types';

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

export function attachSubtasks(tasks: Tasks[], id: Tasks['id'], contents: string[]): void {
	const task = findTask(tasks, id);
	// Ignore stale responses and never overwrite an existing breakdown.
	if (!task || task.children?.length || !contents.length) return;
	task.children = contents.map((content) => ({
		id: crypto.randomUUID(),
		task: content,
		isChecked: false
	}));
	task.isChecked = false;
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
