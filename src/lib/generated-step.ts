import type { GeneratedStep } from './types';

export function isGeneratedStep(value: unknown): value is GeneratedStep {
	if (!value || typeof value !== 'object') return false;

	const step = value as Record<string, unknown>;
	return (
		typeof step.task === 'string' &&
		step.task.trim().length > 0 &&
		typeof step.estimatedMinutes === 'number' &&
		Number.isInteger(step.estimatedMinutes) &&
		step.estimatedMinutes > 0 &&
		step.estimatedMinutes <= 480
	);
}

export function cleanGeneratedStep(step: GeneratedStep): GeneratedStep {
	return {
		task: step.task.trim(),
		estimatedMinutes: normalizeEstimatedMinutes(step.estimatedMinutes)
	};
}

// Five-minute increments keep approximate plans readable and prevent false precision.
export function normalizeEstimatedMinutes(minutes: number): number {
	return Math.min(480, Math.max(5, Math.round(minutes / 5) * 5));
}
