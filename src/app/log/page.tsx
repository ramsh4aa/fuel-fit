"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { History, Loader2, Utensils, Activity, PlusCircle, CheckCircle2, Send, Mic, MicOff } from "lucide-react";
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
        title: "Processing Error",
        description: "AI failed to categorize your input. Please try again with more detail.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      recognition?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      toast({
        title: "Browser Not Supported",
        description: "Speech recognition is not available in your browser. Please try Chrome.",
        variant: "destructive"
      });
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsRecording(true);
    };

    rec.onresult = (event: any) => {
      const current = event.results[event.results.length - 1][0].transcript;
      setTranscript(current);
    };

    rec.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsRecording(false);
      toast({
        title: "Microphone Error",
        description: "Could not access microphone. Please check your browser permissions.",
        variant: "destructive"
      });
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    rec.start();
    setRecognition(rec);
  }, [isRecording, recognition]);

  return (
    <div className="space-y-8 max-w-2xl mx-auto pb-20">
      <header className="space-y-2 text-center">
        <h1 className="text-3xl font-bold text-primary">Voice Activity Log</h1>
        <p className="text-muted-foreground">Log your meals and workouts using your voice.</p>
      </header>

      <Card className="shadow-lg border-none overflow-hidden">
        <CardContent className="p-6 space-y-6">
          <div className="relative">
            <Textarea
              placeholder="e.g., 'I had a salmon salad for lunch' or 'Just finished 30 minutes of cardio at high intensity'"
              className="min-h-[180px] text-lg resize-none p-6 pb-20 focus-visible:ring-accent border-muted bg-muted/20 rounded-2xl"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
            <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center">
              <Button 
                variant={isRecording ? "destructive" : "secondary"} 
                size="sm" 
                className="rounded-full px-6 h-10 transition-all active:scale-95"
                onClick={toggleRecording}
              >
                {isRecording ? (
                  <>
                    <MicOff className="h-4 w-4 mr-2" /> Stop Recording
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 mr-2" /> Start Voice
                  </>
                )}
              </Button>
              <span className="text-xs text-muted-foreground font-mono">
                {transcript.length} chars
              </span>
            </div>
          </div>

          <Button 
            className="w-full h-12 bg-primary text-white hover:bg-primary/90 text-lg font-bold rounded-xl" 
            disabled={isProcessing || !transcript.trim()}
            onClick={handleLogActivity}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing AI...
              </>
            ) : (
              <>
                <Send className="mr-2 h-5 w-5" /> Log Activity
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <History className="h-5 w-5 text-accent" /> Recent Logs
          </h3>
          <Badge variant="outline" className="text-[10px]">{recentLogs.length} entries</Badge>
        </div>
        
        {recentLogs.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed rounded-3xl border-muted bg-muted/5">
            <p className="text-muted-foreground italic">No activities logged today yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentLogs.map((log, index) => (
              <Card key={index} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow rounded-2xl">
                <CardContent className="p-0">
                  <div className="flex min-h-[100px]">
                    <div className={`w-2 ${
                      log.activityType === 'meal' ? 'bg-orange-400' : 
                      log.activityType === 'workout' ? 'bg-accent' : 
                      'bg-blue-400'
                    }`} />
                    <div className="p-5 flex-1 space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2">
                          {log.activityType === 'meal' ? (
                            <Utensils className="h-4 w-4 text-orange-500" />
                          ) : log.activityType === 'workout' ? (
                            <Activity className="h-4 w-4 text-accent" />
                          ) : (
                            <PlusCircle className="h-4 w-4 text-blue-500" />
                          )}
                          <span className="font-black uppercase text-[10px] tracking-widest text-muted-foreground">
                            {log.activityType} Entry
                          </span>
                        </div>
                        <CheckCircle2 className="h-5 w-5 text-accent opacity-50" />
                      </div>
                      
                      <p className="text-sm font-medium leading-relaxed">"{log.description}"</p>
                      
                      <div className="flex flex-wrap gap-2">
                        {log.activityType === 'meal' && (
                          <>
                            <Badge className="bg-orange-50 text-orange-700 hover:bg-orange-50 border-orange-100">{log.mealType}</Badge>
                            {log.foodItems.map((item, i) => <Badge key={i} variant="secondary" className="bg-muted/50 font-normal">{item}</Badge>)}
                            {log.estimatedCalories && <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-primary/20">{log.estimatedCalories} kcal</Badge>}
                          </>
                        )}
                        {log.activityType === 'workout' && (
                          <>
                            <Badge className="bg-accent/10 text-accent hover:bg-accent/10 border-accent/20">{log.workoutType}</Badge>
                            <Badge variant="secondary" className="bg-muted/50">{log.durationMinutes} mins</Badge>
                            <Badge variant="outline" className="border-accent text-accent uppercase text-[9px] font-bold">{log.intensity} Intensity</Badge>
                          </>
                        )}
                        {log.activityType === 'other' && (
                          <>
                            <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 border-blue-100">{log.category}</Badge>
                            {log.notes && <p className="text-xs text-muted-foreground col-span-full">{log.notes}</p>}
                          </>
                        )}
                      </div>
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
