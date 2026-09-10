import assert from 'node:assert/strict';
import test from 'node:test';
import {
	attachSubtasks,
	findTask,
	isTaskComplete,
	removeTask,
	setTaskChecked
} from '../src/lib/task-tree.ts';
import type { Tasks } from '../src/lib/types.ts';

const step = (id: string, checked = false): Tasks => ({ id, task: id, isChecked: checked });
const doneCount = (tasks: Tasks[]) => tasks.filter(isTaskComplete).length;

test('breaking down preserves the parent, its position, and the overall step count', () => {
	const parent = step('Prepare ingredients');
	const tasks = [parent, step('Preheat oven'), step('Bake cake')];
	attachSubtasks(tasks, parent.id, ['Measure flour', 'Gather eggs', 'Soften butter']);
	assert.equal(tasks.length, 3);
	assert.equal(tasks[0], parent);
	assert.deepEqual(
		tasks.map((task) => task.task),
		['Prepare ingredients', 'Preheat oven', 'Bake cake']
	);
	assert.equal(parent.children?.length, 3);
	assert.equal(new Set(parent.children?.map((task) => task.id)).size, 3);
	assert.equal(doneCount(tasks), 0);
});

test('subtask progress counts toward the main plan only when the entire parent is complete', () => {
	const parent = step('Prepare ingredients');
	const tasks = [parent, step('Preheat oven', true)];
	attachSubtasks(tasks, parent.id, ['Measure flour', 'Gather eggs']);
	const [flour, eggs] = parent.children!;
	setTaskChecked(tasks, flour.id, true);
	assert.equal(doneCount(parent.children!), 1);
	assert.equal(isTaskComplete(parent), false);
	assert.equal(doneCount(tasks), 1);
	setTaskChecked(tasks, eggs.id, true);
	assert.equal(isTaskComplete(parent), true);
	assert.equal(doneCount(tasks), 2);
	setTaskChecked(tasks, flour.id, false);
	assert.equal(isTaskComplete(parent), false);
	assert.equal(doneCount(tasks), 1);
});

test('completion propagates through multiple levels without counting grandchildren as main tasks', () => {
	const parent = step('Prepare ingredients');
	const tasks = [parent, step('Bake cake')];
	attachSubtasks(tasks, parent.id, ['Measure flour', 'Gather eggs']);
	const [flour, eggs] = parent.children!;
	attachSubtasks(tasks, flour.id, ['Get the scale', 'Weigh the flour']);
	const [scale, weighing] = flour.children!;
	setTaskChecked(tasks, eggs.id, true);
	setTaskChecked(tasks, scale.id, true);
	assert.equal(doneCount(parent.children!), 1);
	assert.equal(doneCount(tasks), 0);
	setTaskChecked(tasks, weighing.id, true);
	assert.equal(isTaskComplete(flour), true);
	assert.equal(isTaskComplete(parent), true);
	assert.equal(doneCount(tasks), 1);
	assert.equal(tasks.length, 2);
	setTaskChecked(tasks, scale.id, false);
	assert.equal(isTaskComplete(flour), false);
	assert.equal(isTaskComplete(parent), false);
	assert.equal(doneCount(tasks), 0);
});

test('parents cannot bypass unfinished subtasks by being checked manually', () => {
	const parent = step('Prepare ingredients', true);
	const tasks = [parent];
	attachSubtasks(tasks, parent.id, ['Gather eggs']);
	assert.equal(isTaskComplete(parent), false);
	setTaskChecked(tasks, parent.id, true);
	assert.equal(isTaskComplete(parent), false);
	assert.equal(isTaskComplete(parent.children![0]), false);
});

test('nested edits and deletions target the correct task and preserve its siblings', () => {
	const parent = step('Prepare ingredients');
	const tasks = [parent, step('Bake cake')];
	attachSubtasks(tasks, parent.id, ['Flour', 'Eggs']);
	const [flour, eggs] = parent.children!;
	findTask(tasks, flour.id)!.task = 'Measure two cups of flour';
	assert.equal(flour.task, 'Measure two cups of flour');
	assert.equal(eggs.task, 'Eggs');
	setTaskChecked(tasks, eggs.id, true);
	assert.equal(removeTask(tasks, flour.id), true);
	assert.equal(isTaskComplete(parent), true);
	assert.equal(tasks.length, 2);
	assert.equal(removeTask(tasks, eggs.id), true);
	assert.equal(parent.children, undefined);
	assert.equal(isTaskComplete(parent), false);
	setTaskChecked(tasks, parent.id, true);
	assert.equal(isTaskComplete(parent), true);
});

test('late responses and repeated breakdowns never restore deleted tasks or replace existing subtasks', () => {
	const parent = step('Prepare ingredients');
	const tasks = [parent];
	attachSubtasks(tasks, parent.id, ['Flour']);
	const child = parent.children![0];
	setTaskChecked(tasks, child.id, true);
	attachSubtasks(tasks, parent.id, ['Unexpected replacement']);
	assert.equal(parent.children![0], child);
	assert.equal(child.isChecked, true);
	removeTask(tasks, parent.id);
	attachSubtasks(tasks, parent.id, ['Late response']);
	setTaskChecked(tasks, child.id, false);
	assert.equal(tasks.length, 0);
	assert.equal(findTask(tasks, child.id), undefined);
});
