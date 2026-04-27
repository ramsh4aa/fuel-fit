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
  { name: "Warrior II", videoId: "fPZ_lY_L6D0", refImageId: "warrior-2-ref" },
  { name: "Downward Dog", videoId: "6N_AsX65RTM", refImageId: "down-dog-ref" },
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

  useEffect(() => {
    if (progress >= 100 && !isSessionComplete && isCameraActive) {
      const handleComplete = async () => {
        setIsSessionComplete(true);
        stopCamera();
        
        toast({
          title: "Session Complete!",
          description: "Perfect form achieved."
        });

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
      handleComplete();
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
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    let aiInterval: NodeJS.Timeout;
    if (isCameraActive && !isSessionComplete) {
      aiInterval = setInterval(async () => {
        if (accuracy > 0 && accuracy < 90) {
          setIsProcessingAI(true);
          try {
            const result = await realTimePoseCorrection({
              targetPoseName: selectedPose.name,
              userPoseDescription: `Accuracy: ${accuracy}%. ${feedback}. ${detectedPose ? `Detected: ${detectedPose}.` : 'Not detected.'}`,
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
  }, [isCameraActive, selectedPose, isSessionComplete, accuracy, feedback, detectedPose]);

  const analyzePose = useCallback((landmarks: any[], poseName: string) => {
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
  
    let score = 0;
    let tips: string[] = [];
  
    if (poseName === "Warrior II") {
      if (Math.abs(leftWrist.y - leftShoulder.y) < 0.15) score += 25; else tips.push("Align left arm.");
      if (Math.abs(rightWrist.y - rightShoulder.y) < 0.15) score += 25; else tips.push("Align right arm.");
      if (Math.abs(leftShoulder.y - rightShoulder.y) < 0.1) score += 25; else tips.push("Level shoulders.");
      if (Math.abs(leftKnee.x - leftAnkle.x) < 0.2) score += 25; else tips.push("Bend front knee.");
    } else if (poseName === "Tree Pose") {
      if (leftWrist.y < leftShoulder.y && rightWrist.y < rightShoulder.y) score += 35; else tips.push("Arms higher.");
      if (Math.abs(leftShoulder.x - leftHip.x) < 0.2) score += 35; else tips.push("Stand tall.");
      if (Math.abs(leftAnkle.x - rightAnkle.x) < 0.4) score += 30; else tips.push("Steady feet.");
    } else if (poseName === "Plank") {
      if (Math.abs(leftShoulder.y - leftHip.y) < 0.2) score += 35; else tips.push("Lower hips.");
      if (Math.abs(leftHip.y - leftKnee.y) < 0.2) score += 35; else tips.push("Straight legs.");
      if (Math.abs(leftShoulder.y - leftAnkle.y) < 0.4) score += 30; else tips.push("Keep straight line.");
    } else if (poseName === "Downward Dog") {
      if (leftHip.y < leftShoulder.y) score += 35; else tips.push("Hips up.");
      if (leftWrist.y > leftShoulder.y) score += 35; else tips.push("Push palms.");
      if (Math.abs(leftKnee.y - leftAnkle.y) > 0.1) score += 30; else tips.push("Heels down.");
    } else if (poseName === "Cobra") {
      if (leftShoulder.y < leftHip.y) score += 40; else tips.push("Lift chest.");
      if (leftWrist.y > leftShoulder.y) score += 30; else tips.push("Hands down.");
      if (leftHip.y > leftShoulder.y) score += 30; else tips.push("Hips down.");
    }
  
    return {
      accuracy: Math.min(score, 100),
      feedback: score >= 90 ? "Hold this position!" : (tips[0] || "Adjust slightly.")
    };
  }, []);

  const detectPose = useCallback(() => {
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
      const analysis = analyzePose(landmarks, selectedPose.name);
      const isGoodForm = analysis.accuracy > 90;

      drawingUtils.drawConnectors(landmarks, PoseLandmarker.POSE_CONNECTIONS, { 
        color: isGoodForm ? "#22c55e" : "#ef4444", 
        lineWidth: 4 
      });
      drawingUtils.drawLandmarks(landmarks, { 
        color: isGoodForm ? "#86efac" : "#fca5a5", 
        lineWidth: 2, 
        radius: 4 
      });

      setFeedback(analysis.feedback);
      setAccuracy(analysis.accuracy);
      if (analysis.accuracy > 90) setProgress(prev => Math.min(prev + 0.1, 100));
    } else {
      setFeedback("Step into frame.");
      setAccuracy(0);
    }
    animationRef.current = requestAnimationFrame(detectPose);
  }, [analyzePose, selectedPose.name]);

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
        title: "Camera Denied",
        description: "Please allow camera access to use the coach."
      });
    }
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
          <p className="text-muted-foreground text-sm">Computer vision form tracking</p>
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
                <h2 className="text-4xl font-bold mb-2">Perfect Form!</h2>
                {calorieData && (
                  <div className="bg-white/10 p-6 rounded-2xl mb-8 w-full max-w-md backdrop-blur-md">
                    <p className="text-5xl font-bold text-accent mb-2">{calorieData.calories} kcal</p>
                    <p className="text-sm italic text-white/70">{calorieData.explanation}</p>
                  </div>
                )}
                <Button onClick={resetSession} variant="outline" className="text-white border-white hover:bg-white/10 h-12 px-8 rounded-xl">
                  <RefreshCw className="mr-2 h-5 w-5" /> Try Again
                </Button>
              </div>
            )}

            {isCameraActive && (
              <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-10">
                <Badge className="bg-black/40 backdrop-blur-md text-white border-none py-2 px-4 rounded-full">
                  <div className="w-2 h-2 rounded-full bg-accent mr-2 animate-pulse" />
                  ANALYZING: {selectedPose.name.toUpperCase()}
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
                accuracy > 90 ? "bg-accent/80" : "bg-destructive/80"
              )}>
                {accuracy > 90 ? <CheckCircle2 className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
                <div>
                  <p className="font-bold text-sm">{accuracy > 90 ? "PERFECT" : "ADJUSTING"}</p>
                  <p className="text-xs opacity-90">{feedback}</p>
                </div>
              </div>
            )}
          </Card>

          <Card className="overflow-hidden border-none shadow-lg rounded-2xl bg-card">
            <CardHeader className="py-3 px-6 border-b bg-muted/30">
              <CardTitle className="text-base flex items-center gap-2">
                <Eye className="h-4 w-4 text-primary" /> Target Alignment
              </CardTitle>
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
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Tabs defaultValue="guide" className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-xl h-12">
              <TabsTrigger value="guide" className="rounded-lg">Guide</TabsTrigger>
              <TabsTrigger value="stats" className="rounded-lg">Stats</TabsTrigger>
            </TabsList>
            
            <TabsContent value="guide" className="mt-4 space-y-4">
              <Card className="rounded-2xl overflow-hidden border-none shadow-lg bg-black">
                <div className="aspect-video w-full">
                   <iframe
                    className="w-full h-full"
                    src={`https://www.youtube.com/embed/${selectedPose.videoId}?autoplay=0&mute=1`}
                    title="Yoga Guide"
                    allowFullScreen
                  />
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="stats" className="mt-4 space-y-4">
              <Card className="rounded-2xl border-none shadow-sm">
                <CardContent className="pt-6 space-y-6">
                  <div className="text-center space-y-2">
                    <p className="text-5xl font-black text-primary">{Math.round(accuracy)}%</p>
                    <Progress value={accuracy} className="h-3" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span>HOLD PROGRESS</span>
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
