import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { ChatGroq } from '@langchain/groq';
import { cleanGeneratedStep, isGeneratedStep } from '$lib/generated-step';
import type { PlanFeasibility } from '$lib/types';
import type { RequestHandler } from './$types';

type BreakdownMode = 'initial' | 'regenerate' | 'expand';

const isBreakdownMode = (value: unknown): value is BreakdownMode =>
	value === 'initial' || value === 'regenerate' || value === 'expand';

export const POST: RequestHandler = async ({ request }) => {
	const body: unknown = await request.json();
	if (!body || typeof body !== 'object') {
		return json({ error: 'Invalid request body' }, { status: 400 });
	}

	const {
		task,
		mode = 'initial',
		preferredMinutes
	} = body as {
		task?: unknown;
		mode?: unknown;
		preferredMinutes?: unknown;
	};
	if (typeof task !== 'string' || !task.trim() || !isBreakdownMode(mode)) {
		return json({ error: 'A task and valid mode are required' }, { status: 400 });
	}
	if (
		preferredMinutes !== undefined &&
		(typeof preferredMinutes !== 'number' ||
			!Number.isInteger(preferredMinutes) ||
			preferredMinutes < 1 ||
			preferredMinutes > 480)
	) {
		return json(
			{ error: 'preferredMinutes must be a whole number between 1 and 480' },
			{ status: 400 }
		);
	}
	if (!env.GROQ_API_KEY) {
		console.error('Missing GROQ_API_KEY');
		return json({ error: 'Missing GROQ_API_KEY' }, { status: 500 });
	}

	const model = new ChatGroq({
		apiKey: env.GROQ_API_KEY,
		model: 'openai/gpt-oss-20b',
		temperature: 0
	});

	const timePreference = typeof preferredMinutes === 'number' ? preferredMinutes : undefined;
	const instructions: Record<BreakdownMode, string> = {
		initial: `Create the fastest safe, complete route through this task using 1-10 concise, ADHD-friendly micro-steps.
Use fewer steps for simple tasks. Include only work required to achieve the goal.
If the input is nonsense or not a real task, return exactly one brief request for a real task.`,
		regenerate: `Rewrite this single step as exactly one clearer, concrete action.
Keep the original intention and do not add extra steps.`,
		expand: `Break only this step into 2-6 smaller, concrete actions.
Each action must be independently actionable and must not repeat the original step.`
	};

	const prompt = `You are a task-planning assistant.

${instructions[mode]}

For every action, estimate the minimum safe elapsed time for a competent person moving efficiently.
Assume ordinary tools and required materials are already available unless the task says otherwise.
Include unavoidable waiting that blocks completion, but do not add buffer, optional improvements, or leisurely time.
Arrange work that can overlap so its time is not counted twice.
Use five-minute increments for every estimate, from 5 through 480.
Do not include durations in the task text.

Always return only a valid JSON array of objects in this exact shape:
[{"task":"A concise action","estimatedMinutes":10}]
Do not include any other keys, numbering, explanation, or Markdown.

Task: ${JSON.stringify(task.trim())}`;

	try {
		const response = await model.invoke(prompt);
		const content = String(response.content ?? '');
		let subtasks: unknown;
		try {
			subtasks = JSON.parse(content);
		} catch {
			const match = content.match(/\[[\s\S]*\]/);
			if (match) {
				subtasks = JSON.parse(match[0]);
			} else {
				throw new Error('Model did not return JSON array');
			}
		}
		if (
			!Array.isArray(subtasks) ||
			subtasks.length === 0 ||
			!subtasks.every(isGeneratedStep) ||
			(mode === 'regenerate' && subtasks.length !== 1)
		) {
			throw new Error('Model returned invalid subtasks');
		}

		const cleanedSteps = subtasks.map(cleanGeneratedStep);
		const estimatedTotalMinutes = cleanedSteps.reduce(
			(total, step) => total + step.estimatedMinutes,
			0
		);
		let feasibility: PlanFeasibility = 'unconstrained';
		if (mode === 'initial' && timePreference !== undefined) {
			feasibility = estimatedTotalMinutes <= timePreference ? 'fits' : 'too_short';
		}

		return json({
			subtasks: cleanedSteps,
			estimatedTotalMinutes,
			feasibility,
			preferredMinutes: timePreference
		});
	} catch (err) {
		console.error('breakdown failed', err);
		return json({ error: 'Breakdown failed' }, { status: 500 });
	}
};
