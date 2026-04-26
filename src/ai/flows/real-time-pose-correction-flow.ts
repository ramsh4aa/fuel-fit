
'use server';
/**
 * @fileOverview A Genkit flow for providing real-time AI pose coaching feedback.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const RealTimePoseCorrectionInputSchema = z.object({
  targetPoseName: z.string().describe('The name of the yoga pose the user is currently attempting.'),
  userPoseDescription:
    z.string().describe(
      'A detailed description of the user\'s current pose, derived from computer vision analysis.'
    ),
  currentTimestamp: z.string().optional().describe('The current timestamp of the feedback request, for context.'),
});

const RealTimePoseCorrectionOutputSchema = z.object({
  verbalFeedback: z
    .string()
    .describe(
      'Specific, actionable verbal feedback for the user to correct their pose.'
    ),
  visualFeedbackAreas: z
    .array(z.string())
    .describe(
      'An array of key body parts or areas that require visual highlighting for correction.'
    ),
  isPoseCorrect: z.boolean().describe('True if the user\'s pose is considered correct, false otherwise.'),
});

export type RealTimePoseCorrectionInput = z.infer<typeof RealTimePoseCorrectionInputSchema>;
export type RealTimePoseCorrectionOutput = z.infer<typeof RealTimePoseCorrectionOutputSchema>;

const prompt = ai.definePrompt({
  name: 'realTimePoseCorrectionPrompt',
  input: { schema: RealTimePoseCorrectionInputSchema },
  output: { schema: RealTimePoseCorrectionOutputSchema },
  prompt: `You are an expert yoga instructor providing real-time feedback. Your goal is to help the user achieve perfect form.

The user is currently attempting the "{{{targetPoseName}}}" pose.

Based on the analysis: "{{{userPoseDescription}}}", please provide concise, actionable feedback and identify specific body parts that need correction. Keep instructions short as the user is actively practicing.`,
});

const realTimePoseCorrectionFlow = ai.defineFlow(
  {
    name: 'realTimePoseCorrectionFlow',
    inputSchema: RealTimePoseCorrectionInputSchema,
    outputSchema: RealTimePoseCorrectionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Failed to get output from real-time pose correction prompt.');
    }
    return output;
  }
);

export async function realTimePoseCorrection(input: RealTimePoseCorrectionInput): Promise<RealTimePoseCorrectionOutput> {
  return await realTimePoseCorrectionFlow(input);
}
