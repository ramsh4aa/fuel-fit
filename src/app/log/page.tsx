"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { History, Loader2, Utensils, Activity, PlusCircle, CheckCircle2, Send } from "lucide-react";
import { logVoiceActivity } from "@/ai/flows/voice-activity-logging-flow";
import type { VoiceActivityOutput } from "@/ai/flows/voice-activity-logging-flow";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function VoiceLogger() {
  const [transcript, setTranscript] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentLogs, setRecentLogs] = useState<VoiceActivityOutput[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  const handleLogActivity = async () => {
    if (!transcript.trim()) {
      toast({
        title: "Empty input",
        description: "Please enter or record a description of your activity.",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const result = await logVoiceActivity({ voiceTranscript: transcript });
      setRecentLogs(prev => [result, ...prev]);
      setTranscript("");
      toast({
        title: "Activity logged!",
        description: `Successfully added your ${result.activityType} entry.`,
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to process activity log. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      recognition?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast({
        title: "Not supported",
        description: "Your browser doesn't support voice recording. Try Chrome.",
        variant: "destructive"
      });
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (event: any) => {
      let finalTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) setTranscript(finalTranscript);
    };

    rec.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      toast({
        title: "Recording error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive"
      });
      setIsRecording(false);
    };

    rec.onend = () => setIsRecording(false);

    rec.start();
    setRecognition(rec);
    setIsRecording(true);
  };

  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      <header className="space-y-2 text-center">
        <h1 className="text-3xl font-bold text-primary">Voice Activity Log</h1>
        <p className="text-muted-foreground">Just say what you did or ate, and our AI will track it for you.</p>
      </header>

      <Card className="shadow-lg border-none">
        <CardContent className="p-6 space-y-6">
          <div className="relative">
            <Textarea
              placeholder="Example: 'I had two avocados and a protein shake for breakfast' or 'Just finished a 45 minute power yoga flow'."
              className="min-h-[150px] text-lg resize-none p-6 pb-16 focus-visible:ring-accent border-muted bg-muted/30"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
            <div className="absolute bottom-4 left-6 right-6 flex justify-between items-center">
              <Button
                variant={isRecording ? "destructive" : "secondary"}
                size="sm"
                className="rounded-full group"
                onClick={toggleRecording}
              >
                <div className={`h-3 w-3 rounded-full mr-2 ${isRecording ? 'bg-white animate-pulse' : 'bg-destructive'}`} />
                {isRecording ? "Stop Recording" : "Tap to Speak"}
              </Button>
              <span className="text-xs text-muted-foreground font-medium">
                {transcript.length} characters
              </span>
            </div>
          </div>

          <Button
            className="w-full h-12 bg-primary text-white hover:bg-primary/90"
            disabled={isProcessing || !transcript}
            onClick={handleLogActivity}
          >
            {isProcessing ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <Send className="mr-2 h-5 w-5" />
            )}
            Process Activity
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <History className="h-5 w-5 text-accent" /> Recent Activity
        </h3>

        {recentLogs.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed rounded-xl border-muted bg-muted/10">
            <p className="text-muted-foreground">No recent activity logged yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentLogs.map((log, index) => (
              <Card key={index} className="overflow-hidden animate-in slide-in-from-left duration-300">
                <CardContent className="p-0">
                  <div className="flex">
                    <div className={`w-2 ${log.activityType === 'meal' ? 'bg-orange-400' : log.activityType === 'workout' ? 'bg-accent' : 'bg-primary'}`} />
                    <div className="p-4 flex-1 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2">
                          {log.activityType === 'meal' ? (
                            <Utensils className="h-4 w-4 text-orange-500" />
                          ) : log.activityType === 'workout' ? (
                            <Activity className="h-4 w-4 text-accent" />
                          ) : (
                            <PlusCircle className="h-4 w-4 text-primary" />
                          )}
                          <span className="font-bold uppercase text-xs tracking-wider">{log.activityType} LOG</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">JUST NOW</span>
                      </div>

                      <p className="text-sm font-medium italic text-muted-foreground">"{log.description}"</p>

                      <div className="flex flex-wrap gap-2 pt-2 border-t">
                        {log.activityType === 'meal' && (
                          <>
                            <Badge variant="outline">{log.mealType}</Badge>
                            {log.foodItems.map((item, i) => <Badge key={i} variant="secondary">{item}</Badge>)}
                            {log.estimatedCalories && <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">{log.estimatedCalories} kcal</Badge>}
                          </>
                        )}
                        {log.activityType === 'workout' && (
                          <>
                            <Badge variant="outline">{log.workoutType}</Badge>
                            <Badge variant="secondary">{log.durationMinutes} mins</Badge>
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 uppercase text-[10px]">{log.intensity} Intensity</Badge>
                          </>
                        )}
                        {log.activityType === 'other' && (
                          <>
                            <Badge variant="outline">{log.category}</Badge>
                            {log.notes && <p className="text-xs text-muted-foreground">{log.notes}</p>}
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center px-4">
                      <CheckCircle2 className="h-6 w-6 text-accent" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}