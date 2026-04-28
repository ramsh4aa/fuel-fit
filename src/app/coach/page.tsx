"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Video, VideoOff, CheckCircle2, AlertCircle, RefreshCw, Volume2, Info, Eye, Play, Zap } from "lucide-react";
import { realTimePoseCorrection } from "@/ai/flows/real-time-pose-correction-flow";
import { estimateCalories } from "@/ai/flows/automated-calorie-tracking-flow";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { PoseLandmarker, FilesetResolver, DrawingUtils } from "@mediapipe/tasks-vision";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Image from "next/image";

const YOGA_POSES = [
  { name: "Warrior II", videoId: "ieh7gRIBM68", refImageId: "warrior-2-ref" },
  { name: "Downward Dog", videoId: "OYTTLk_JdLo", refImageId: "down-dog-ref" },
  { name: "Tree Pose", videoId: "f_vi0FcOTfo", refImageId: "tree-pose-ref" },
  { name: "Plank", videoId: "pvIjsG5Svck", refImageId: "plank-ref" },
  { name: "Cobra", videoId: "JDcdhTuycOI", refImageId: "cobra-ref" }
];

export default function PoseCoach() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const animationRef = useRef<number | null>(null);
  
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [selectedPose, setSelectedPose] = useState(YOGA_POSES[0]);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [accuracy, setAccuracy] = useState(0);
  const [feedback, setFeedback] = useState("Align your body to start...");
  const [aiCoachFeedback, setAiCoachFeedback] = useState<{ verbal: string, areas: string[] } | null>(null);
  const [progress, setProgress] = useState(0);
  const [isSessionComplete, setIsSessionComplete] = useState(false);
  const [calorieData, setCalorieData] = useState<{ calories: number; explanation?: string } | null>(null);
  const [detectedPose, setDetectedPose] = useState<string | null>(null);


  const stopCamera = useCallback(() => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (videoRef.current && videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  // Effect to handle session completion when progress reaches 100
  useEffect(() => {
    if (progress >= 100 && !isSessionComplete && isCameraActive) {
      setIsSessionComplete(true);
      stopCamera();
      
      toast({
        title: "Session Complete!",
        description: "You've mastered the form for this pose."
      });

      // Fetch AI calorie tracking
      const getCalories = async () => {
        try {
          const result = await estimateCalories({
            exerciseType: "Yoga - " + selectedPose.name,
            movementIntensity: "medium",
            durationMinutes: 5,
            userWeightKg: 70
          });
          setCalorieData({
            calories: result.estimatedCaloriesBurned,
            explanation: result.explanation
          });
        } catch (e) {
          console.error("Calorie tracking error:", e);
        }
      };
      getCalories();
    }
  }, [progress, isSessionComplete, isCameraActive, selectedPose.name, stopCamera]);

  useEffect(() => {
    async function loadPoseModel() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm"
        );

        poseLandmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
        });
      } catch (err) {
        console.error("Failed to load MediaPipe model:", err);
      }
    }
    loadPoseModel();

    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    let aiInterval: NodeJS.Timeout;
    if (isCameraActive && !isSessionComplete) {
      aiInterval = setInterval(async () => {
        if (accuracy > 0 && accuracy < 85) {
          setIsProcessingAI(true);
          try {
            const result = await realTimePoseCorrection({
              targetPoseName: selectedPose.name,
              userPoseDescription: `Accuracy: ${accuracy}%. ${feedback}. ${detectedPose ? `Detected pose: ${detectedPose}.` : 'Pose not clearly detected.'}`,
              currentTimestamp: new Date().toISOString(),
            });
            setAiCoachFeedback({
              verbal: result.verbalFeedback,
              areas: result.visualFeedbackAreas
            });
          } catch (e) {
            console.error("AI Coach error:", e);
          } finally {
            setIsProcessingAI(false);
          }
        }
      }, 15000);
    }
    return () => clearInterval(aiInterval);
  }, [isCameraActive, selectedPose, isSessionComplete, accuracy, feedback]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadeddata = () => {
          videoRef.current?.play();
          setIsCameraActive(true);
          detectPose();
        };
      }
    } catch (err) {
      console.error("Camera access error:", err);
      toast({
        variant: "destructive",
        title: "Camera Access Denied",
        description: "Please allow camera permissions to use the AI Coach."
      });
    }
  };

  const analyzePose = (landmarks: any[], poseName: string) => {
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftWrist = landmarks[15];
    const rightWrist = landmarks[16];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    const leftKnee = landmarks[25];
    const rightKnee = landmarks[26];
    const leftAnkle = landmarks[27];
    const rightAnkle = landmarks[28];
  
    // Score every pose
    const scores: Record<string, number> = {};
  
    // Warrior II
    let s = 0;
    if (Math.abs(leftWrist.y - leftShoulder.y) < 0.12) s += 25;
    if (Math.abs(rightWrist.y - rightShoulder.y) < 0.12) s += 25;
    if (Math.abs(leftShoulder.y - rightShoulder.y) < 0.08) s += 25;
    if (Math.abs(leftKnee.x - leftAnkle.x) < 0.18) s += 25;
    scores["Warrior II"] = s;
  
    // Tree Pose
    s = 0;
    if (leftWrist.y < leftShoulder.y && rightWrist.y < rightShoulder.y) s += 35;
    if (Math.abs(leftShoulder.x - leftHip.x) < 0.15) s += 35;
    if (Math.abs(leftAnkle.x - rightAnkle.x) < 0.35) s += 30;
    scores["Tree Pose"] = s;
  
    // Plank
    s = 0;
    if (Math.abs(leftShoulder.y - leftHip.y) < 0.18) s += 35;
    if (Math.abs(leftHip.y - leftKnee.y) < 0.18) s += 35;
    if (Math.abs(leftShoulder.y - leftAnkle.y) < 0.35) s += 30;
    scores["Plank"] = s;
  
    // Downward Dog
    s = 0;
    if (leftHip.y < leftShoulder.y) s += 35;
    if (leftWrist.y > leftShoulder.y) s += 35;
    if (Math.abs(leftKnee.y - leftAnkle.y) > 0.15) s += 30;
    scores["Downward Dog"] = s;
  
    // Cobra
    s = 0;
    if (leftShoulder.y < leftHip.y) s += 40;
    if (leftWrist.y > leftShoulder.y) s += 30;
    if (leftHip.y > leftShoulder.y) s += 30;
    scores["Cobra"] = s;
  
    // Find best matching pose
    const bestPose = Object.entries(scores).reduce((a, b) => a[1] > b[1] ? a : b);
    if (bestPose[1] >= 60) {
      setDetectedPose(bestPose[0]);
    } else {
      setDetectedPose(null);
    }
  
    // Now score the selected pose with feedback
    let score = 0;
    let tips: string[] = [];
  
    if (poseName === "Warrior II") {
      if (Math.abs(leftWrist.y - leftShoulder.y) < 0.12) score += 25; else tips.push("Level your left arm.");
      if (Math.abs(rightWrist.y - rightShoulder.y) < 0.12) score += 25; else tips.push("Level your right arm.");
      if (Math.abs(leftShoulder.y - rightShoulder.y) < 0.08) score += 25; else tips.push("Keep shoulders even.");
      if (Math.abs(leftKnee.x - leftAnkle.x) < 0.18) score += 25; else tips.push("Deepen your front knee bend.");
    } else if (poseName === "Tree Pose") {
      if (leftWrist.y < leftShoulder.y && rightWrist.y < rightShoulder.y) score += 35; else tips.push("Reach arms higher.");
      if (Math.abs(leftShoulder.x - leftHip.x) < 0.15) score += 35; else tips.push("Stand taller.");
      if (Math.abs(leftAnkle.x - rightAnkle.x) < 0.35) score += 30; else tips.push("Steady your balance.");
    } else if (poseName === "Plank") {
      if (Math.abs(leftShoulder.y - leftHip.y) < 0.18) score += 35; else tips.push("Lower your hips.");
      if (Math.abs(leftHip.y - leftKnee.y) < 0.18) score += 35; else tips.push("Engage your legs.");
      if (Math.abs(leftShoulder.y - leftAnkle.y) < 0.35) score += 30; else tips.push("Keep a straight line.");
    } else if (poseName === "Downward Dog") {
      if (leftHip.y < leftShoulder.y) score += 35; else tips.push("Lift hips to ceiling.");
      if (leftWrist.y > leftShoulder.y) score += 35; else tips.push("Push through palms.");
      if (Math.abs(leftKnee.y - leftAnkle.y) > 0.15) score += 30; else tips.push("Press heels down.");
    } else if (poseName === "Cobra") {
      if (leftShoulder.y < leftHip.y) score += 40; else tips.push("Lift chest forward.");
      if (leftWrist.y > leftShoulder.y) score += 30; else tips.push("Hands under shoulders.");
      if (leftHip.y > leftShoulder.y) score += 30; else tips.push("Relax hips down.");
    }
  
    return {
      accuracy: Math.min(score, 100),
      feedback: score >= 85 ? "Hold this position!" : (tips[0] || "Adjust slightly.")
    };
  };

  const detectPose = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = poseLandmarkerRef.current;

    if (!video || !canvas || !landmarker || !video.videoWidth) {
      animationRef.current = requestAnimationFrame(detectPose);
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const results = landmarker.detectForVideo(video, performance.now());

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (results.landmarks && results.landmarks.length > 0) {
      const landmarks = results.landmarks[0];
      const drawingUtils = new DrawingUtils(ctx);
      drawingUtils.drawConnectors(landmarks, PoseLandmarker.POSE_CONNECTIONS, { color: "hsl(var(--accent))", lineWidth: 4 });
      drawingUtils.drawLandmarks(landmarks, { color: "#ffffff", lineWidth: 2, radius: 4 });

      const analysis = analyzePose(landmarks, selectedPose.name);
      setFeedback(analysis.feedback);
      setAccuracy(analysis.accuracy);
      if (analysis.accuracy > 85) setProgress(prev => Math.min(prev + 0.1, 100));
    } else {
      setFeedback("Step back into frame.");
      setAccuracy(0);
    }
    animationRef.current = requestAnimationFrame(detectPose);
  };

  const resetSession = () => {
    setProgress(0);
    setAccuracy(0);
    setAiCoachFeedback(null);
    setIsSessionComplete(false);
    setCalorieData(null);
    startCamera();
  };

  const refImage = useMemo(() => PlaceHolderImages.find(img => img.id === selectedPose.refImageId), [selectedPose]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
            <Video className="h-8 w-8" /> AI Pose Coach
          </h1>
          <p className="text-muted-foreground text-sm">Real-time computer vision analysis</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {YOGA_POSES.map(pose => (
            <Button
              key={pose.name}
              variant={selectedPose.name === pose.name ? "default" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => {
                setSelectedPose(pose);
                setProgress(0);
                setAccuracy(0);
                setAiCoachFeedback(null);
              }}
            >
              {pose.name}
            </Button>
          ))}
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Tracker Card */}
          <Card className="overflow-hidden bg-black aspect-video relative flex items-center justify-center border-none shadow-xl rounded-2xl">
            <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover mirror-x" playsInline muted />
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover mirror-x" />
            
            {!isCameraActive && !isSessionComplete && (
              <div className="z-10 text-center space-y-4 bg-black/60 p-8 rounded-2xl backdrop-blur-sm">
                <VideoOff className="h-16 w-16 text-white/50 mx-auto" />
                <p className="text-white font-medium">Ready to master {selectedPose.name}?</p>
                <Button onClick={startCamera} className="bg-accent hover:bg-accent/90 text-white px-8 h-12 rounded-xl">
                  Start Session
                </Button>
              </div>
            )}

            {isSessionComplete && (
              <div className="absolute inset-0 z-20 bg-primary/95 flex flex-col items-center justify-center text-white p-6 text-center animate-in zoom-in duration-300">
                <CheckCircle2 className="h-24 w-24 text-accent mb-4" />
                <h2 className="text-4xl font-bold mb-2">Well Done!</h2>
                {calorieData && (
                  <div className="bg-white/10 p-6 rounded-2xl mb-8 w-full max-w-md backdrop-blur-md">
                    <p className="text-xs uppercase tracking-widest text-white/60 mb-1">Estimated Burn</p>
                    <p className="text-5xl font-bold text-accent mb-2">{calorieData.calories} kcal</p>
                    <p className="text-sm italic text-white/70">{calorieData.explanation}</p>
                  </div>
                )}
                <Button onClick={resetSession} variant="outline" className="text-white border-white hover:bg-white/10 h-12 px-8 rounded-xl">
                  <RefreshCw className="mr-2 h-5 w-5" /> Practice Again
                </Button>
              </div>
            )}

            {isCameraActive && (
              <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-10">
                <Badge className="bg-black/40 backdrop-blur-md text-white border-none py-2 px-4 rounded-full">
  <div className="w-2 h-2 rounded-full bg-accent mr-2 animate-pulse" />
  {detectedPose 
    ? `DETECTED: ${detectedPose.toUpperCase()}` 
    : `ANALYZING: ${selectedPose.name.toUpperCase()}`}
</Badge>
                {isProcessingAI && (
                  <Badge variant="outline" className="bg-primary/20 backdrop-blur-md text-white border-white/20">
                    <RefreshCw className="h-3 w-3 mr-2 animate-spin" /> Coach thinking...
                  </Badge>
                )}
              </div>
            )}

            {isCameraActive && accuracy > 0 && (
              <div className={cn(
                "absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] backdrop-blur-md text-white p-4 rounded-2xl flex items-center gap-4 transition-all duration-300 z-10",
                accuracy > 85 ? "bg-accent/80" : "bg-destructive/80"
              )}>
                {accuracy > 85 ? <CheckCircle2 className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
                <div>
                  <p className="font-bold text-sm">{accuracy > 85 ? "PERFECT FORM" : "ADJUST YOUR FORM"}</p>
                  <p className="text-xs opacity-90">{feedback}</p>
                </div>
              </div>
            )}
          </Card>

          {/* Reference Alignment Image - Directly Below Tracker */}
          <Card className="overflow-hidden border-none shadow-lg rounded-2xl bg-card">
            <CardHeader className="py-3 px-6 flex flex-row items-center justify-between border-b bg-muted/30">
              <CardTitle className="text-base flex items-center gap-2">
                <Eye className="h-4 w-4 text-primary" /> Target Alignment Reference
              </CardTitle>
              <Badge variant="secondary" className="font-mono text-[10px] uppercase">{selectedPose.name}</Badge>
            </CardHeader>
            <div className="relative aspect-video w-full bg-muted">
              {refImage && (
                <Image 
                  src={refImage.imageUrl} 
                  alt={selectedPose.name} 
                  fill 
                  className="object-cover" 
                  data-ai-hint={refImage.imageHint} 
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-6 flex items-center gap-2">
                <div className="h-1.5 w-8 bg-accent rounded-full" />
                <span className="text-white text-xs font-bold uppercase tracking-wider">Ideal Form Guideline</span>
              </div>
            </div>
          </Card>

          {aiCoachFeedback && (
            <Card className="bg-accent/5 border-accent/20 rounded-2xl">
              <CardContent className="p-4 flex gap-4">
                <div className="bg-accent/20 p-3 rounded-full h-fit">
                  <Volume2 className="h-5 w-5 text-accent" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-primary uppercase">Audio Coach Advice</p>
                  <p className="text-sm leading-relaxed">{aiCoachFeedback.verbal}</p>
                  <div className="flex gap-2 mt-2">
                    {aiCoachFeedback.areas.map(area => (
                      <Badge key={area} variant="outline" className="text-[10px] uppercase border-accent/30 text-accent">
                        Focus: {area}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Tabs defaultValue="guide" className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-xl h-12">
              <TabsTrigger value="guide" className="rounded-lg">Video Guide</TabsTrigger>
              <TabsTrigger value="stats" className="rounded-lg">Stats</TabsTrigger>
            </TabsList>
            
            <TabsContent value="guide" className="mt-4 space-y-4">
              <Card className="rounded-2xl overflow-hidden border-none shadow-lg bg-black group relative">
                <div className="aspect-video w-full relative">
                   <iframe
                    className="w-full h-full"
                    src={`https://www.youtube.com/embed/${selectedPose.videoId}?autoplay=0&mute=1&controls=1`}
                    title="Yoga Guide"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="p-4 bg-primary text-white flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm">{selectedPose.name} Masterclass</p>
                    <p className="text-[10px] opacity-70">Follow professional alignment</p>
                  </div>
                  <Play className="h-5 w-5 text-accent fill-current" />
                </div>
              </Card>

              <Card className="rounded-2xl bg-muted/30 border-none">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                    <Info className="h-3 w-3" /> Setup Tips
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground space-y-2">
                  <p>• Place your device at chest height.</p>
                  <p>• Ensure your entire mat is visible.</p>
                  <p>• Side-view is best for most poses.</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="stats" className="mt-4 space-y-4">
              <Card className="rounded-2xl border-none shadow-sm">
                <CardContent className="pt-6 space-y-6">
                  <div className="text-center space-y-2">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Accuracy Meter</p>
                    <p className="text-5xl font-black text-primary">{Math.round(accuracy)}%</p>
                    <Progress value={accuracy} className="h-3" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] uppercase tracking-tighter font-bold">
                      <span>Hold Completion</span>
                      <span>{Math.floor(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2 bg-muted" />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <style jsx global>{`
        .mirror-x { transform: scaleX(-1); }
      `}</style>
    </div>
  );
}