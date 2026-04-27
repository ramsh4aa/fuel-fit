'use server';
/**
 * @fileOverview This file implements a Genkit flow for voice-based activity logging.
 * It converts a transcribed voice message into a structured log entry.
 *
 * - logVoiceActivity - A function that handles the voice activity logging process.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MealLogSchema = z.object({
  activityType: z.literal('meal'),
  description: z.string().describe('The original verbal description of the activity.'),
  foodItems: z.array(z.string()).describe('List of food items consumed.'),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack', 'other']).describe('The type of meal (e.g., breakfast, lunch, dinner, snack).'),
  estimatedCalories: z.number().optional().describe('Estimated calories for the meal.'),
});

const WorkoutLogSchema = z.object({
  activityType: z.literal('workout'),
  description: z.string().describe('The original verbal description of the activity.'),
  workoutType: z.enum(['yoga', 'strength training', 'cardio', 'stretching', 'other']).describe('The type of workout performed.'),
  durationMinutes: z.number().describe('The duration of the workout in minutes.'),
  exercises: z.array(z.string()).describe('List of exercises performed during the workout.'),
  intensity: z.enum(['low', 'medium', 'high']).describe('The intensity of the workout.'),
});

const OtherActivityLogSchema = z.object({
  activityType: z.literal('other'),
  description: z.string().describe('The original verbal description of the activity.'),
  category: z.string().describe('The category of the activity (e.g., sleep, meditation, daily activity).'),
  notes: z.string().describe('Any additional notes about the activity.'),
});

const VoiceActivityOutputSchema = z.discriminatedUnion('activityType', [
  MealLogSchema,
  WorkoutLogSchema,
  OtherActivityLogSchema,
]);

const VoiceActivityInputSchema = z.object({
  voiceTranscript: z.string().describe('The transcribed voice message describing a meal, workout, or daily activity.'),
});

/**
 * Types for the flow, exported to be used by the client.
 */
export type VoiceActivityInput = z.infer<typeof VoiceActivityInputSchema>;
export type VoiceActivityOutput = z.infer<typeof VoiceActivityOutputSchema>;

const loggingPrompt = ai.definePrompt({
  name: 'voiceActivityLoggingPrompt',
  input: {schema: VoiceActivityInputSchema},
  output: {schema: VoiceActivityOutputSchema},
  prompt: `You are an AI wellness assistant. Analyze the transcript and extract structured log data.
Identify if it is a meal, a workout, or another activity.

Transcript: "{{{voiceTranscript}}}"`,
});

const voiceActivityLoggingFlow = ai.defineFlow(
  {
    name: 'voiceActivityLoggingFlow',
    inputSchema: VoiceActivityInputSchema,
    outputSchema: VoiceActivityOutputSchema,
  },
  async input => {
    const {output} = await loggingPrompt(input);
    if (!output) {
      throw new Error('Failed to process voice activity. The model returned no output.');
    }
    return output;
  }
);

/**
 * Server Action to log voice activity.
 */
export async function logVoiceActivity(input: VoiceActivityInput): Promise<VoiceActivityOutput> {
  return await voiceActivityLoggingFlow(input);
}
