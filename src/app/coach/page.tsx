"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Video, VideoOff, Play, CheckCircle2, AlertCircle, RefreshCw, Volume2 } from "lucide-react";
import { realTimePoseCorrection, RealTimePoseCorrectionOutput } from "@/ai/flows/real-time-pose-correction-flow";
import { estimateCalories } from "@/ai/flows/automated-calorie-tracking-flow";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const YOGA_POSES = [
  "Warrior II",
  "Downward Dog",
  "Tree Pose",
  "Plank",
  "Cobra"
];

export default function PoseCoach() {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [selectedPose, setSelectedPose] = useState(YOGA_POSES[0]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<RealTimePoseCorrectionOutput | null>(null);
  const [progress, setProgress] = useState(0);
  const [isSessionComplete, setIsSessionComplete] = useState(false);
  const [calorieData, setCalorieData] = useState<{ calories: number; explanation?: string } | null>(null);

  // Simulation interval for "CV analysis"
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isCameraActive && !isSessionComplete) {
      interval = setInterval(async () => {
        setIsProcessing(true);
        try {
          // Simulate CV input based on pose
          const simulatedDescriptions: Record<string, string> = {
            "Warrior II": "Front knee is bent at 80 degrees, back leg is straight, arms are parallel to the floor but right arm is slightly lower than ideal.",
            "Downward Dog": "Spine is rounded, heels are 3 inches off the ground, hands are shoulder-width apart.",
            "Tree Pose": "Balance is steady, right foot is placed on the left inner thigh, arms are extended upwards.",
          };

          const result = await realTimePoseCorrection({
            targetPoseName: selectedPose,
            userPoseDescription: simulatedDescriptions[selectedPose] || "User is attempting the pose with minor misalignments."
          });
          
          setFeedback(result);
          if (result.isPoseCorrect) {
            setProgress(prev => Math.min(prev + 10, 100));
          }
        } catch (error) {
          console.error(error);
        } finally {
          setIsProcessing(false);
        }
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [isCameraActive, selectedPose, isSessionComplete]);

  useEffect(() => {
    if (progress >= 100 && !isSessionComplete) {
      handleCompleteSession();
    }
  }, [progress]);

  const handleCompleteSession = async () => {
    setIsSessionComplete(true);
    setIsCameraActive(false);
    toast({
      title: "Pose Perfected!",
      description: "You've successfully held the pose with correct form.",
    });

    try {
      const calorieResult = await estimateCalories({
        exerciseType: "Yoga - " + selectedPose,
        movementIntensity: "medium",
        durationMinutes: 5,
        userWeightKg: 70
      });
      setCalorieData({
        calories: calorieResult.estimatedCaloriesBurned,
        explanation: calorieResult.explanation
      });
    } catch (e) {
      console.error(e);
    }
  };

  const resetSession = () => {
    setProgress(0);
    setFeedback(null);
    setIsSessionComplete(false);
    setCalorieData(null);
    setIsCameraActive(true);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
            <Video className="h-6 w-6" /> AI Pose Coach
          </h1>
          <p className="text-muted-foreground text-sm">Real-time posture analysis & correction</p>
        </div>
        {!isSessionComplete && (
          <div className="flex gap-2">
            {YOGA_POSES.map(pose => (
              <Button
                key={pose}
                variant={selectedPose === pose ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setSelectedPose(pose);
                  setProgress(0);
                  setFeedback(null);
                }}
              >
                {pose}
              </Button>
            ))}
          </div>
        )}
      </header>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Camera Simulation View */}
        <Card className="md:col-span-2 overflow-hidden bg-black aspect-video relative flex items-center justify-center border-none shadow-xl">
          {!isCameraActive && !isSessionComplete ? (
            <div className="text-center space-y-4">
              <div className="bg-white/10 p-4 rounded-full inline-block">
                <VideoOff className="h-12 w-12 text-white/50" />
              </div>
              <p className="text-white/70 font-medium">Camera is inactive</p>
              <Button onClick={() => setIsCameraActive(true)} className="bg-accent hover:bg-accent/90">
                Start Coaching Session
              </Button>
            </div>
          ) : isSessionComplete ? (
            <div className="absolute inset-0 bg-primary/90 flex flex-col items-center justify-center text-white p-6 text-center animate-in zoom-in duration-300">
              <CheckCircle2 className="h-20 w-20 text-accent mb-4" />
              <h2 className="text-3xl font-bold mb-2">Pose Complete!</h2>
              <p className="mb-6 max-w-xs">Excellent form. Your accuracy was consistent throughout the hold.</p>
              
              {calorieData && (
                <div className="bg-white/10 p-4 rounded-lg mb-6 w-full max-w-sm">
                  <p className="text-sm uppercase tracking-wider text-white/60">Estimated Calories Burned</p>
                  <p className="text-4xl font-bold text-accent">{calorieData.calories} kcal</p>
                  {calorieData.explanation && <p className="text-xs mt-2 italic text-white/70">{calorieData.explanation}</p>}
                </div>
              )}

              <Button onClick={resetSession} variant="outline" className="text-white border-white hover:bg-white/10">
                <RefreshCw className="mr-2 h-4 w-4" /> Practice Another Pose
              </Button>
            </div>
          ) : (
            <>
              {/* Simulated Camera Feed Background */}
              <div className="absolute inset-0 opacity-40 bg-[url('https://picsum.photos/seed/yoga-studio/1280/720')] bg-cover bg-center" />
              
              {/* Skeleton Overlay Placeholder */}
              <div className="absolute inset-0 flex items-center justify-center">
                 <div className="relative w-64 h-96 border-2 border-white/20 rounded-full flex flex-col items-center pt-8">
                    <div className="w-12 h-12 rounded-full border-2 border-accent mb-2 animate-pulse" />
                    <div className="w-1 h-32 bg-accent/40 rounded-full" />
                    <div className="absolute top-20 flex gap-12">
                      <div className={cn("w-1 h-24 rotate-12 bg-accent/40 rounded-full", feedback?.visualFeedbackAreas.includes("right arm") && "bg-destructive animate-bounce")} />
                      <div className="w-1 h-24 -rotate-12 bg-accent/40 rounded-full" />
                    </div>
                 </div>
              </div>

              {/* Real-time HUD */}
              <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none">
                <Badge className="bg-black/50 backdrop-blur-md text-white border-none py-1.5 px-3">
                  <div className="w-2 h-2 rounded-full bg-accent mr-2 animate-pulse" />
                  LIVE ANALYSIS: {selectedPose}
                </Badge>
                {isProcessing && (
                  <Badge variant="outline" className="bg-white/10 backdrop-blur-md text-white border-white/20">
                    <RefreshCw className="h-3 w-3 mr-2 animate-spin" /> Analyzing form...
                  </Badge>
                )}
              </div>

              {/* Instant Feedback Overlay */}
              {feedback && !feedback.isPoseCorrect && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] bg-destructive/90 backdrop-blur-md text-white p-4 rounded-xl flex items-center gap-3 animate-in slide-in-from-bottom-4">
                  <AlertCircle className="h-6 w-6 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">CORRECTION NEEDED</p>
                    <p className="text-xs opacity-90">{feedback.verbalFeedback}</p>
                  </div>
                </div>
              )}

              {feedback && feedback.isPoseCorrect && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] bg-accent/90 backdrop-blur-md text-white p-4 rounded-xl flex items-center gap-3 animate-in slide-in-from-bottom-4">
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">PERFECT FORM</p>
                    <p className="text-xs opacity-90">{feedback.verbalFeedback}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>

        {/* Instructions & Coaching Panel */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Session Progress</CardTitle>
              <CardDescription>Achieve 100% accuracy to complete</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span>Accuracy Score</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
              <div className="p-3 bg-muted rounded-lg text-xs space-y-2">
                <p className="font-semibold text-primary uppercase tracking-wider">Coach's Tip</p>
                <p className="text-muted-foreground leading-relaxed">
                  Focus on your breath and keep your core engaged. Small adjustments lead to big improvements in stability.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Key Areas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {["Core", "Spine", "Shoulders", "Knees", "Ankles"].map(part => (
                  <Badge 
                    key={part} 
                    variant={feedback?.visualFeedbackAreas.includes(part.toLowerCase()) ? "destructive" : "secondary"}
                    className="text-[10px]"
                  >
                    {part}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Button variant="outline" className="w-full" onClick={() => toast({ title: "Audio Feedback", description: "Audio coaching is now enabled." })}>
            <Volume2 className="mr-2 h-4 w-4" /> Voice Guidance ON
          </Button>
        </div>
      </div>
    </div>
  );
}
