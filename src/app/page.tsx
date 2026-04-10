import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, TrendingUp, Mic, Video, Activity, Clock, Flame } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Image from "next/image";

export default function Dashboard() {
  const heroImage = PlaceHolderImages.find(img => img.id === "hero-yoga");

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-primary">Good morning, Alex</h1>
        <p className="text-muted-foreground">You have a guided yoga session scheduled for today.</p>
      </header>

      {/* Hero Section */}
      <Card className="overflow-hidden border-none shadow-lg relative h-64 md:h-80 group cursor-pointer">
        {heroImage && (
          <Image
            src={heroImage.imageUrl}
            alt={heroImage.description}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            data-ai-hint={heroImage.imageHint}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-6 space-y-4">
          <Badge className="bg-accent hover:bg-accent text-accent-foreground border-none">FEATURED WORKOUT</Badge>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-white">Morning Vinyasa Flow</h2>
            <p className="text-white/80 text-sm">Focus: Flexibility • 25 Minutes • Intermediate</p>
          </div>
          <Button asChild className="bg-white text-primary hover:bg-white/90">
            <Link href="/library">
              <Play className="mr-2 h-4 w-4 fill-current" /> Start Session
            </Link>
          </Button>
        </div>
      </Card>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Sessions", value: "12", icon: Activity, color: "text-primary" },
          { label: "Minutes", value: "480", icon: Clock, color: "text-blue-600" },
          { label: "Calories", value: "2,450", icon: Flame, color: "text-orange-500" },
          { label: "Accuracy", value: "92%", icon: TrendingUp, color: "text-accent" },
        ].map((stat, i) => (
          <Card key={i} className="border-none shadow-sm bg-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={cn("p-2 rounded-lg bg-muted", stat.color)}>
                <stat.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                <p className="text-xl font-bold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <section className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Zap className="h-5 w-5 text-accent" /> Quick Actions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/coach">
              <Card className="hover:border-accent transition-colors group">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="bg-primary/10 p-3 rounded-full group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
                    <Video className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">Pose Coach</p>
                    <p className="text-xs text-muted-foreground">Real-time correction</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/log">
              <Card className="hover:border-accent transition-colors group">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="bg-primary/10 p-3 rounded-full group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
                    <Mic className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">Voice Log</p>
                    <p className="text-xs text-muted-foreground">Log meal or activity</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="space-y-4">
          <h3 className="text-lg font-semibold">Recent Performance</h3>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {[
                  { pose: "Warrior II", score: 98, date: "Yesterday" },
                  { pose: "Downward Dog", score: 85, date: "2 days ago" },
                  { pose: "Tree Pose", score: 92, date: "3 days ago" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4">
                    <div className="flex flex-col">
                      <span className="font-medium">{item.pose}</span>
                      <span className="text-xs text-muted-foreground">{item.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-primary">{item.score}%</span>
                      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-accent" 
                          style={{ width: `${item.score}%` }} 
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
import { Zap } from "lucide-react";
