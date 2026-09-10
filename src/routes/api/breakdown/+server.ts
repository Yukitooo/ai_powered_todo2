import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { ChatGroq } from '@langchain/groq';
import type { RequestHandler } from './$types';

type BreakdownMode = 'initial' | 'regenerate' | 'expand';

const isBreakdownMode = (value: unknown): value is BreakdownMode =>
	value === 'initial' || value === 'regenerate' || value === 'expand';

export const POST: RequestHandler = async ({ request }) => {
	const body: unknown = await request.json();
	if (!body || typeof body !== 'object') {
		return json({ error: 'Invalid request body' }, { status: 400 });
	}

	const { task, mode = 'initial' } = body as { task?: unknown; mode?: unknown };
	if (typeof task !== 'string' || !task.trim() || !isBreakdownMode(mode)) {
		return json({ error: 'A task and valid mode are required' }, { status: 400 });
	}

	if (!env.GROQ_API_KEY) {
		console.error('Missing GROQ_API_KEY');
		return json({ error: 'Missing GROQ_API_KEY' }, { status: 500 });
	}

	const model = new ChatGroq({
		apiKey: env.GROQ_API_KEY,
		model: 'openai/gpt-oss-20b'
	});

	const instructions: Record<BreakdownMode, string> = {
		initial: `Break the task into 3-10 concise, ADHD-friendly micro-steps.
If the input is nonsense or not a real task, return exactly one sarcastic roast asking for a real task.`,
		regenerate: `Rewrite this single step as exactly one clearer, concrete action.
Keep the original intention and do not add extra steps.`,
		expand: `Break only this step into 2-6 smaller, concrete actions.
Each action must be independently actionable and must not repeat the original step.`
	};

	const prompt = `You are a task-planning assistant.

${instructions[mode]}

Always return only a valid JSON array of strings.
Do not number the actions or wrap the JSON in Markdown.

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
			!subtasks.every((item) => typeof item === 'string' && item.trim().length > 0) ||
			(mode === 'regenerate' && subtasks.length !== 1)
		) {
			throw new Error('Model returned invalid subtasks');
		}

		return json({ subtasks: subtasks.map((item) => item.trim()) });
	} catch (err) {
		console.error('breakdown failed', err);
		return json({ error: 'Breakdown failed' }, { status: 500 });
	}
};
