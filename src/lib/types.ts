export interface Tasks {
	id: string | number;
	task: string;
	isChecked: boolean;
	children?: Tasks[];
}

export interface TaskCard {
	id: number;
	title: string;
	description: string;
	task: Tasks[];
}
