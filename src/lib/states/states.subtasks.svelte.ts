import type { Tasks } from '$lib/types';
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

	editTask(id: Tasks['id'], content: string) {
		const task = findTask(tasks, id);
		if (task) task.task = content;
	},

	setChecked(id: Tasks['id'], checked: boolean) {
		setTaskChecked(tasks, id, checked);
	},

	addSubtasks(id: Tasks['id'], contents: string[]) {
		attachSubtasks(tasks, id, contents);
	}
};
