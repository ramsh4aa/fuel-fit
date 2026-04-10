'use server';
/**
 * @fileOverview This file implements a Genkit flow for estimating calories burned during a workout session.
 *
 * - estimateCalories - A function that handles the calorie estimation process.
 * - AutomatedCalorieTrackingInput - The input type for the estimateCalories function.
 * - AutomatedCalorieTrackingOutput - The return type for the estimateCalories function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AutomatedCalorieTrackingInputSchema = z.object({
  exerciseType: z
    .string()
    .describe('The type of exercise performed (e.g., yoga, strength training, cardio).'),
  movementIntensity: z
    .enum(['low', 'medium', 'high'])
    .describe('The intensity level of the workout.'),
  durationMinutes: z
    .number()
    .min(1)
    .describe('The duration of the workout session in minutes.'),
  userWeightKg: z
    .number()
    .min(20)
    .optional()
    .describe(
      'The user\'s weight in kilograms, used for a more accurate calorie estimation.'
    ),
});
export type AutomatedCalorieTrackingInput = z.infer<
  typeof AutomatedCalorieTrackingInputSchema
>;

const AutomatedCalorieTrackingOutputSchema = z.object({
  estimatedCaloriesBurned: z
    .number()
    .describe('The estimated number of calories burned during the workout.'),
  explanation: z
    .string()
    .optional()
    .describe('An optional explanation of how the calorie estimate was derived.'),
});
export type AutomatedCalorieTrackingOutput = z.infer<
  typeof AutomatedCalorieTrackingOutputSchema
>;

export async function estimateCalories(
  input: AutomatedCalorieTrackingInput
): Promise<AutomatedCalorieTrackingOutput> {
  return automatedCalorieTrackingFlow(input);
}

const estimateCaloriesPrompt = ai.definePrompt({
  name: 'estimateCaloriesPrompt',
  input: {schema: AutomatedCalorieTrackingInputSchema},
  output: {schema: AutomatedCalorieTrackingOutputSchema},
  prompt: `You are a fitness expert specializing in calorie expenditure.

Estimate the total calories burned for a workout session with the following details:

Exercise Type: {{{exerciseType}}}
Movement Intensity: {{{movementIntensity}}}
Duration: {{{durationMinutes}}} minutes
{{#if userWeightKg}}User Weight: {{{userWeightKg}}} kg{{/if}}

Provide the estimated calories burned as a whole number. If user weight is not provided, use an average adult weight for your calculation. Justify your estimate briefly in the explanation field.`,
});

const automatedCalorieTrackingFlow = ai.defineFlow(
  {
    name: 'automatedCalorieTrackingFlow',
    inputSchema: AutomatedCalorieTrackingInputSchema,
    outputSchema: AutomatedCalorieTrackingOutputSchema,
  },
  async input => {
    const {output} = await estimateCaloriesPrompt(input);
    if (!output) {
      throw new Error('Failed to estimate calories. The model returned no output.');
    }
    return output;
  }
);
