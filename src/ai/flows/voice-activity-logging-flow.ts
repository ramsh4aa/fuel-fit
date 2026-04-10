'use server';
/**
 * @fileOverview This file implements a Genkit flow for voice-based activity logging.
 * It converts a transcribed voice message into a structured log entry for meals, workouts, or other activities.
 *
 * - logVoiceActivity - A function that processes a voice transcript and returns a structured activity log.
 * - VoiceActivityInput - The input type for the logVoiceActivity function.
 * - VoiceActivityOutput - The return type for the logVoiceActivity function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const VoiceActivityInputSchema = z.object({
  voiceTranscript: z.string().describe('The transcribed voice message describing a meal, workout, or daily activity.'),
});
export type VoiceActivityInput = z.infer<typeof VoiceActivityInputSchema>;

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

export const VoiceActivityOutputSchema = z.discriminatedUnion('activityType', [
  MealLogSchema,
  WorkoutLogSchema,
  OtherActivityLogSchema,
]);
export type VoiceActivityOutput = z.infer<typeof VoiceActivityOutputSchema>;

const prompt = ai.definePrompt({
  name: 'voiceActivityLoggingPrompt',
  input: { schema: VoiceActivityInputSchema },
  output: { schema: VoiceActivityOutputSchema },
  prompt: `You are an AI assistant designed to log daily activities from spoken descriptions. Your task is to analyze the provided voice transcript and extract structured information about meals, workouts, or other daily activities.

Identify the activity type (meal, workout, or other) and populate the corresponding fields.
The 'description' field should always contain the original voice transcript.

If the activity is a meal:
- Set 'activityType' to 'meal'.
- List the individual food items in the 'foodItems' array.
- Determine the 'mealType' (breakfast, lunch, dinner, snack, or other).
- Estimate the 'estimatedCalories' as a number if possible, otherwise omit this field.

If the activity is a workout:
- Set 'activityType' to 'workout'.
- Identify the 'workoutType' (e.g., yoga, strength training, cardio, stretching, other).
- Estimate the 'durationMinutes' as a number.
- List the specific exercises performed in the 'exercises' array.
- Determine the 'intensity' (low, medium, or high).

If the activity is anything else:
- Set 'activityType' to 'other'.
- Provide a general 'category' for the activity (e.g., sleep, meditation, daily activity).
- Add any additional 'notes' about the activity.

Ensure all output adheres strictly to the provided JSON schema.

Voice Transcript: "{{{voiceTranscript}}}"`,
});

const voiceActivityLoggingFlow = ai.defineFlow(
  {
    name: 'voiceActivityLoggingFlow',
    inputSchema: VoiceActivityInputSchema,
    outputSchema: VoiceActivityOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);

export async function logVoiceActivity(input: VoiceActivityInput): Promise<VoiceActivityOutput> {
  return voiceActivityLoggingFlow(input);
}
