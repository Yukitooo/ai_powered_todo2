import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanGeneratedStep, normalizeEstimatedMinutes } from '../src/lib/generated-step.ts';
import {
	attachSubtasks,
	findTask,
	formatDuration,
	getPlanMinutes,
	getPlanRemainingMinutes,
	getTaskMinutes,
	isTaskComplete,
	removeTask,
	setTaskChecked
} from '../src/lib/task-tree.ts';
import type { Tasks } from '../src/lib/types.ts';

const step = (id: string, checked = false, estimatedMinutes = 10): Tasks => ({
	id,
	task: id,
	estimatedMinutes,
	isChecked: checked
});
const generated = (task: string, estimatedMinutes = 5) => ({ task, estimatedMinutes });
const doneCount = (tasks: Tasks[]) => tasks.filter(isTaskComplete).length;

test('breaking down preserves the parent, its position, and the overall step count', () => {
	const parent = step('Prepare ingredients');
	const tasks = [parent, step('Preheat oven'), step('Bake cake')];
	attachSubtasks(tasks, parent.id, [
		generated('Measure flour'),
		generated('Gather eggs'),
		generated('Soften butter')
	]);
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
	attachSubtasks(tasks, parent.id, [generated('Measure flour'), generated('Gather eggs')]);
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
	attachSubtasks(tasks, parent.id, [generated('Measure flour'), generated('Gather eggs')]);
	const [flour, eggs] = parent.children!;
	attachSubtasks(tasks, flour.id, [generated('Get the scale'), generated('Weigh the flour')]);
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
	attachSubtasks(tasks, parent.id, [generated('Gather eggs')]);
	assert.equal(isTaskComplete(parent), false);
	setTaskChecked(tasks, parent.id, true);
	assert.equal(isTaskComplete(parent), false);
	assert.equal(isTaskComplete(parent.children![0]), false);
});

test('nested edits and deletions target the correct task and preserve its siblings', () => {
	const parent = step('Prepare ingredients');
	const tasks = [parent, step('Bake cake')];
	attachSubtasks(tasks, parent.id, [generated('Flour'), generated('Eggs')]);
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
	attachSubtasks(tasks, parent.id, [generated('Flour')]);
	const child = parent.children![0];
	setTaskChecked(tasks, child.id, true);
	attachSubtasks(tasks, parent.id, [generated('Unexpected replacement')]);
	assert.equal(parent.children![0], child);
	assert.equal(child.isChecked, true);
	removeTask(tasks, parent.id);
	attachSubtasks(tasks, parent.id, [generated('Late response')]);
	setTaskChecked(tasks, child.id, false);
	assert.equal(tasks.length, 0);
	assert.equal(findTask(tasks, child.id), undefined);
});

test('duration totals count only leaves and completed leaves drop out of remaining time', () => {
	const parent = step('Prepare ingredients', false, 30);
	const bake = step('Bake', false, 30);
	const tasks = [parent, bake];
	attachSubtasks(tasks, parent.id, [generated('Gather ingredients', 10), generated('Mix', 15)]);

	assert.equal(getTaskMinutes(parent), 25);
	assert.equal(getPlanMinutes(tasks), 55);
	assert.equal(getPlanRemainingMinutes(tasks), 55);

	setTaskChecked(tasks, parent.children![0].id, true);
	assert.equal(getPlanRemainingMinutes(tasks), 45);
	setTaskChecked(tasks, parent.children![1].id, true);
	assert.equal(getPlanRemainingMinutes(tasks), 30);
});

test('duration formatting stays compact', () => {
	assert.equal(formatDuration(10), '10 min');
	assert.equal(formatDuration(60), '1 hr');
	assert.equal(formatDuration(75), '1 hr 15 min');
});

test('generated estimates use consistent five-minute increments', () => {
	assert.equal(normalizeEstimatedMinutes(1), 5);
	assert.equal(normalizeEstimatedMinutes(44), 45);
	assert.equal(normalizeEstimatedMinutes(62), 60);
	assert.equal(normalizeEstimatedMinutes(478), 480);
	assert.deepEqual(cleanGeneratedStep({ task: '  Cook dinner  ', estimatedMinutes: 44 }), {
		task: 'Cook dinner',
		estimatedMinutes: 45
	});
});
