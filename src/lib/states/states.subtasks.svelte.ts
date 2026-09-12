import type { GeneratedStep, Tasks } from '$lib/types';
import { attachSubtasks, findTask, removeTask, setTaskChecked } from '$lib/task-tree';

let tasks = $state<Tasks[]>([]);
let title = $state('');

export const taskStore = {
	get tasks() {
		return tasks;
	},

	get title() {
		return title;
	},

	addTask(task: Tasks) {
		tasks = [...tasks, task];
	},

	setTask(newTasks: Tasks[], planTitle = '') {
		tasks = newTasks;
		title = planTitle;
	},

	deleteTask(id: Tasks['id']) {
		removeTask(tasks, id);
	},

	editTask(id: Tasks['id'], content: string, estimatedMinutes?: number) {
		const task = findTask(tasks, id);
		if (task) {
			task.task = content;
			if (
				!task.children?.length &&
				typeof estimatedMinutes === 'number' &&
				Number.isInteger(estimatedMinutes) &&
				estimatedMinutes > 0 &&
				estimatedMinutes <= 480
			) {
				task.estimatedMinutes = estimatedMinutes;
			}
		}
	},

	setChecked(id: Tasks['id'], checked: boolean) {
		setTaskChecked(tasks, id, checked);
	},

	addSubtasks(id: Tasks['id'], steps: GeneratedStep[]) {
		attachSubtasks(tasks, id, steps);
	}
};
