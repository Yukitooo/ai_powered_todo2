export interface Tasks {
	id: string | number;
	task: string;
	estimatedMinutes: number;
	isChecked: boolean;
	children?: Tasks[];
}

export interface GeneratedStep {
	task: string;
	estimatedMinutes: number;
}

export type PlanFeasibility = 'unconstrained' | 'fits' | 'too_short';

export interface TaskCard {
	id: number;
	title: string;
	description: string;
	task: Tasks[];
}
