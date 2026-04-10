"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell 
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Award, Target, Calendar, ChevronRight } from "lucide-react";

const accuracyData = [
  { day: "Mon", score: 72 },
  { day: "Tue", score: 75 },
  { day: "Wed", score: 82 },
  { day: "Thu", score: 80 },
  { day: "Fri", score: 88 },
  { day: "Sat", score: 92 },
  { day: "Sun", score: 95 },
];

const poseStabilityData = [
  { name: "Warrior II", stability: 94 },
  { name: "Tree Pose", stability: 82 },
  { name: "Down Dog", stability: 88 },
  { name: "Plank", stability: 91 },
  { name: "Cobra", stability: 96 },
];

export default function ProgressDashboard() {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">Your Progress</h1>
          <p className="text-muted-foreground">Tracking your journey to perfection.</p>
        </div>
        <Badge variant="outline" className="h-8 gap-2">
          <Calendar className="h-4 w-4" /> Last 7 Days
        </Badge>
      </header>

      {/* Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary text-primary-foreground border-none">
          <CardContent className="p-6 space-y-2">
            <Award className="h-8 w-8 text-accent mb-2" />
            <h3 className="text-lg font-bold">Consistency King</h3>
            <p className="text-sm opacity-80 leading-relaxed">You've practiced for 7 consecutive days! This is your longest streak yet.</p>
          </CardContent>
        </Card>
        
        <Card className="bg-accent text-accent-foreground border-none">
          <CardContent className="p-6 space-y-2">
            <TrendingUp className="h-8 w-8 text-white mb-2" />
            <h3 className="text-lg font-bold">+18% Form Accuracy</h3>
            <p className="text-sm opacity-80 leading-relaxed">Your spine alignment has improved significantly this week compared to last.</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-none shadow-sm">
          <CardContent className="p-6 space-y-2">
            <Target className="h-8 w-8 text-primary mb-2" />
            <h3 className="text-lg font-bold">Weekly Goal</h3>
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>300 mins practiced</span>
                <span>85%</span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: '85%' }} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Weekly Accuracy Chart */}
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Weekly Accuracy Improvement</CardTitle>
            <CardDescription>Average pose correctness percentage per day</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={accuracyData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 2 }}
                />
                <Area type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pose Stability Rankings */}
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Pose Stability Index</CardTitle>
            <CardDescription>Comparison of hold quality across your common poses</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={poseStabilityData} layout="vertical">
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} tick={{fontSize: 12, fill: '#374151', fontWeight: 500}} />
                <Tooltip 
                  cursor={{fill: 'transparent'}}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="stability" radius={[0, 4, 4, 0]} barSize={20}>
                  {poseStabilityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? 'hsl(var(--accent))' : 'hsl(var(--primary))'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Goal List */}
      <section className="space-y-4">
        <h3 className="text-xl font-bold">Upcoming Milestones</h3>
        <div className="space-y-3">
          {[
            { title: "Level Up: Zen Master", progress: "Practice 15 more days", complete: false },
            { title: "Unlock Advanced Library", progress: "Achieve 95% overall accuracy", complete: false },
            { title: "First 60min Session", progress: "Completed Yesterday", complete: true },
          ].map((goal, i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-card rounded-xl border border-muted hover:border-accent transition-colors cursor-pointer group">
              <div className="flex items-center gap-4">
                <div className={`h-2.5 w-2.5 rounded-full ${goal.complete ? 'bg-accent' : 'bg-muted-foreground/30'}`} />
                <div>
                  <p className={`font-semibold ${goal.complete ? 'line-through opacity-50' : ''}`}>{goal.title}</p>
                  <p className="text-xs text-muted-foreground">{goal.progress}</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
