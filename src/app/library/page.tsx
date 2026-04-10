"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Play, Clock, BarChart, Heart, Filter } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Image from "next/image";

const categories = ["All", "Yoga", "Strength", "Cardio", "Meditation", "Flexibility"];

const workouts = [
  { id: 1, title: "Morning Vinyasa", category: "Yoga", level: "Beginner", duration: "15 min", imageId: "yoga-warrior" },
  { id: 2, title: "Power Yoga Flow", category: "Yoga", level: "Advanced", duration: "45 min", imageId: "hero-yoga" },
  { id: 3, title: "Deep Core Strength", category: "Strength", level: "Intermediate", duration: "30 min", imageId: "strength-training" },
  { id: 4, title: "HIIT Blast", category: "Cardio", level: "Intermediate", duration: "20 min", imageId: "cardio-workout" },
  { id: 5, title: "Restorative Stretching", category: "Flexibility", level: "All Levels", duration: "25 min", imageId: "yoga-meditation" },
  { id: 6, title: "Sun Salutations", category: "Yoga", level: "Beginner", duration: "10 min", imageId: "yoga-warrior" },
];

export default function Library() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredWorkouts = workouts.filter(w => {
    const matchesCategory = activeCategory === "All" || w.category === activeCategory;
    const matchesSearch = w.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <h1 className="text-3xl font-bold text-primary">Workout Library</h1>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search for a workout or yoga style..." 
              className="pl-10 h-11"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button variant="outline" className="h-11">
            <Filter className="mr-2 h-4 w-4" /> Filter
          </Button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map(cat => (
            <Button
              key={cat}
              variant={activeCategory === cat ? "default" : "secondary"}
              size="sm"
              className="rounded-full px-5"
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredWorkouts.map(workout => {
          const image = PlaceHolderImages.find(img => img.id === workout.imageId);
          return (
            <Card key={workout.id} className="group overflow-hidden border-none shadow-md hover:shadow-xl transition-all">
              <div className="relative aspect-video">
                {image && (
                  <Image 
                    src={image.imageUrl} 
                    alt={workout.title} 
                    fill 
                    className="object-cover transition-transform group-hover:scale-105"
                    data-ai-hint={image.imageHint}
                  />
                )}
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                <Button 
                  size="icon" 
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/90 text-primary hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity rounded-full h-12 w-12"
                >
                  <Play className="h-6 w-6 fill-current" />
                </Button>
                <div className="absolute bottom-2 left-2">
                  <Badge className="bg-primary/80 backdrop-blur-sm border-none">{workout.level}</Badge>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute top-2 right-2 text-white hover:bg-white/20 rounded-full"
                >
                  <Heart className="h-5 w-5" />
                </Button>
              </div>
              <CardContent className="p-4 space-y-2">
                <CardTitle className="text-lg group-hover:text-primary transition-colors">{workout.title}</CardTitle>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {workout.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <BarChart className="h-3 w-3" /> {workout.category}
                  </span>
                </div>
              </CardContent>
              <CardFooter className="px-4 pb-4 pt-0">
                <Button className="w-full bg-secondary text-primary hover:bg-primary hover:text-white transition-all">
                  Start Practice
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {filteredWorkouts.length === 0 && (
        <div className="text-center py-20 space-y-4">
          <div className="bg-muted p-6 rounded-full inline-block">
            <Search className="h-12 w-12 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-bold">No workouts found</h2>
          <p className="text-muted-foreground">Try adjusting your filters or search terms.</p>
          <Button onClick={() => { setActiveCategory("All"); setSearchQuery(""); }}>Clear All Filters</Button>
        </div>
      )}
    </div>
  );
}
