'use server';
/**
 * @fileOverview A Genkit flow for providing real-time AI pose coaching feedback.
 *
 * - realTimePoseCorrection - A function that handles the pose correction process.
 * - RealTimePoseCorrectionInput - The input type for the realTimePoseCorrection function.
 * - RealTimePoseCorrectionOutput - The return type for the realTimePoseCorrection function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const RealTimePoseCorrectionInputSchema = z.object({
  targetPoseName: z.string().describe('The name of the yoga pose the user is currently attempting.'),
  userPoseDescription:
    z.string().describe(
      'A detailed description of the user\'s current pose, derived from computer vision analysis. This should highlight key joint positions, angles, and any observed deviations from ideal form. Example: "Left knee is bent at 120 degrees, right arm is slightly lower than ideal, shoulders are hunched."' // eslint-disable-line prettier/prettier
    ),
  currentTimestamp: z.string().optional().describe('The current timestamp of the feedback request, for context.'),
});
export type RealTimePoseCorrectionInput = z.infer<typeof RealTimePoseCorrectionInputSchema>;

const RealTimePoseCorrectionOutputSchema = z.object({
  verbalFeedback: z
    .string()
    .describe(
      'Specific, actionable verbal feedback for the user to correct their pose. Example: "Straighten your left leg slightly, lift your right arm to match your left."' // eslint-disable-line prettier/prettier
    ),
  visualFeedbackAreas: z
    .array(z.string())
    .describe(
      'An array of key body parts or areas that require visual highlighting for correction. Example: ["left knee", "right arm", "shoulders"]' // eslint-disable-line prettier/prettier
    ),
  isPoseCorrect: z.boolean().describe('True if the user\'s pose is considered correct, false otherwise.'),
});
export type RealTimePoseCorrectionOutput = z.infer<typeof RealTimePoseCorrectionOutputSchema>;

export async function realTimePoseCorrection(input: RealTimePoseCorrectionInput): Promise<RealTimePoseCorrectionOutput> {
  return realTimePoseCorrectionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'realTimePoseCorrectionPrompt',
  input: { schema: RealTimePoseCorrectionInputSchema },
  output: { schema: RealTimePoseCorrectionOutputSchema },
  prompt: `You are an expert yoga instructor providing real-time feedback. Your goal is to help the user achieve perfect form for their yoga pose.

The user is currently attempting the "{{{targetPoseName}}}" pose.

Based on the computer vision analysis of their current pose: "{{{userPoseDescription}}}", please provide concise, actionable verbal feedback and identify specific body parts that need visual correction. Determine if the pose is correct based on the provided description.

If the pose is correct or nearly correct, provide encouraging feedback and set 'isPoseCorrect' to true. If there are deviations, set 'isPoseCorrect' to false and provide clear instructions.

Example of good feedback:
verbalFeedback: "Lift your chest, press through your back heel more."
visualFeedbackAreas: ["chest", "back heel"]
isPoseCorrect: false

Example of correct pose:
verbalFeedback: "Excellent! Your {{{targetPoseName}}} pose is perfectly aligned. Hold strong!"
visualFeedbackAreas: []
isPoseCorrect: true`,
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
