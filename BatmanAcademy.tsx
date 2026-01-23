import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { GlitchText } from "@/components/GlitchText";
import { useAppContext } from "@/App";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { JournalEntry, WorkoutLog, TrainingRecord } from "@shared/schema";
import {
  ArrowLeft,
  Power,
  Dumbbell,
  Brain,
  BookOpen,
  Clock,
  Target,
  Shield,
  Play,
  Plus,
  Save,
  ChevronRight,
  Flame,
  Heart,
  Zap,
  Eye,
  Moon,
  Calendar,
  TrendingUp,
  Award,
  Skull,
  Swords,
  Wind,
} from "lucide-react";
import { format } from "date-fns";

type AcademySection = "overview" | "physical" | "detective" | "journal" | "protocol";

const WORKOUT_PROGRAMS = [
  {
    id: "strength",
    name: "STRENGTH PROTOCOL",
    icon: Dumbbell,
    description: "Build raw power like the Batman",
    exercises: [
      { name: "Pull-ups", sets: 4, reps: "12-15", muscle: "Back" },
      { name: "Push-ups", sets: 4, reps: "25-30", muscle: "Chest" },
      { name: "Squats", sets: 4, reps: "20", muscle: "Legs" },
      { name: "Plank", sets: 3, reps: "60s", muscle: "Core" },
      { name: "Dips", sets: 3, reps: "15", muscle: "Triceps" },
      { name: "Lunges", sets: 3, reps: "12 each", muscle: "Legs" },
    ],
  },
  {
    id: "combat",
    name: "COMBAT CONDITIONING",
    icon: Swords,
    description: "Train like you're facing Gotham's worst",
    exercises: [
      { name: "Shadow Boxing", sets: 5, reps: "3 min", muscle: "Full Body" },
      { name: "Burpees", sets: 4, reps: "15", muscle: "Cardio" },
      { name: "Mountain Climbers", sets: 4, reps: "30s", muscle: "Core" },
      { name: "Jump Squats", sets: 3, reps: "15", muscle: "Explosiveness" },
      { name: "Sprawls", sets: 3, reps: "12", muscle: "Defense" },
      { name: "Heavy Bag Work", sets: 5, reps: "2 min", muscle: "Power" },
    ],
  },
  {
    id: "cardio",
    name: "ENDURANCE PROTOCOL",
    icon: Wind,
    description: "Outlast any pursuit",
    exercises: [
      { name: "Running", sets: 1, reps: "5km", muscle: "Cardio" },
      { name: "Jump Rope", sets: 5, reps: "2 min", muscle: "Coordination" },
      { name: "Stair Sprints", sets: 8, reps: "30s", muscle: "Power" },
      { name: "Swimming", sets: 1, reps: "1km", muscle: "Full Body" },
      { name: "Cycling", sets: 1, reps: "30 min", muscle: "Legs" },
    ],
  },
  {
    id: "flexibility",
    name: "STEALTH & FLEXIBILITY",
    icon: Eye,
    description: "Move through shadows unseen",
    exercises: [
      { name: "Dynamic Stretching", sets: 1, reps: "10 min", muscle: "Full Body" },
      { name: "Yoga Flow", sets: 1, reps: "20 min", muscle: "Flexibility" },
      { name: "Balance Training", sets: 3, reps: "2 min", muscle: "Core" },
      { name: "Hip Mobility", sets: 3, reps: "15 each", muscle: "Hips" },
      { name: "Shoulder Mobility", sets: 3, reps: "12 each", muscle: "Shoulders" },
    ],
  },
];

const CASE_STUDIES = [
  {
    id: "riddler-cipher",
    title: "THE RIDDLER CIPHER",
    difficulty: "MEDIUM",
    description: "A series of cryptic messages have been left at crime scenes. Decode the pattern.",
    evidence: ["Cipher text found at 3 locations", "Each uses different encoding", "Time-sensitive clues"],
    skills: ["Pattern Recognition", "Cryptography", "Pressure Handling"],
  },
  {
    id: "missing-person",
    title: "THE VANISHING",
    difficulty: "HARD",
    description: "A prominent citizen disappeared without a trace. The police have no leads.",
    evidence: ["Last seen footage", "Financial records", "Phone records", "Witness statements"],
    skills: ["Interview Techniques", "Financial Analysis", "Timeline Construction"],
  },
  {
    id: "drug-ring",
    title: "DROPS IN THE DARK",
    difficulty: "EXPERT",
    description: "A new drug is flooding Gotham's streets. Track it to the source.",
    evidence: ["Street informant intel", "Distribution patterns", "Lab analysis results"],
    skills: ["Network Mapping", "Undercover Tactics", "Chemical Analysis"],
  },
];

const MOODS = [
  { id: "focused", label: "FOCUSED", icon: Target },
  { id: "angry", label: "VENGEANCE", icon: Flame },
  { id: "determined", label: "DETERMINED", icon: Shield },
  { id: "reflective", label: "REFLECTIVE", icon: Moon },
  { id: "vigilant", label: "VIGILANT", icon: Eye },
];

function OverviewSection({ stats }: { stats: { workouts: number; entries: number; training: number } }) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="w-24 h-24 mx-auto mb-4 border-2 border-[#d22] flex items-center justify-center" style={{ clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)" }}>
          <Shield className="w-12 h-12 text-[#d22]" />
        </div>
        <GlitchText text="Batman Training Academy" className="text-2xl font-bold uppercase tracking-widest" />
        <p className="text-sm text-[#d22]/60 mt-2">Become the symbol Gotham needs</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-black/40 border border-[#3a0000] p-4 text-center" style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}>
          <Dumbbell className="w-6 h-6 mx-auto text-[#d22]/60 mb-2" />
          <div className="text-2xl font-bold text-[#d22]">{stats.workouts}</div>
          <div className="text-[10px] text-[#d22]/50 uppercase">Workouts</div>
        </div>
        <div className="bg-black/40 border border-[#3a0000] p-4 text-center" style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}>
          <BookOpen className="w-6 h-6 mx-auto text-[#d22]/60 mb-2" />
          <div className="text-2xl font-bold text-[#d22]">{stats.entries}</div>
          <div className="text-[10px] text-[#d22]/50 uppercase">Journal</div>
        </div>
        <div className="bg-black/40 border border-[#3a0000] p-4 text-center" style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}>
          <Target className="w-6 h-6 mx-auto text-[#d22]/60 mb-2" />
          <div className="text-2xl font-bold text-[#d22]">{stats.training}</div>
          <div className="text-[10px] text-[#d22]/50 uppercase">Drills</div>
        </div>
      </div>

      <div className="bg-black/40 border border-[#3a0000] p-4" style={{ clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))" }}>
        <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-4">The Path of the Batman</div>
        <div className="space-y-3 text-sm text-[#d22]/80">
          <p>"I'm not Batman yet. I have to be more than that."</p>
          <p className="text-[#d22]/50 italic">- Year Two, The Batman (2022)</p>
        </div>
        <div className="mt-4 pt-4 border-t border-[#3a0000]">
          <div className="text-[10px] text-[#d22]/40 uppercase mb-2">Training Philosophy</div>
          <ul className="space-y-2 text-xs text-[#d22]/60">
            <li className="flex items-center gap-2"><ChevronRight className="w-3 h-3 text-[#d22]" /> Physical conditioning daily</li>
            <li className="flex items-center gap-2"><ChevronRight className="w-3 h-3 text-[#d22]" /> Sharpen the detective mind</li>
            <li className="flex items-center gap-2"><ChevronRight className="w-3 h-3 text-[#d22]" /> Control the fear within</li>
            <li className="flex items-center gap-2"><ChevronRight className="w-3 h-3 text-[#d22]" /> Document everything</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function PhysicalSection() {
  const [activeWorkout, setActiveWorkout] = useState<string | null>(null);
  const [completedExercises, setCompletedExercises] = useState<string[]>([]);
  const [workoutStarted, setWorkoutStarted] = useState(false);

  const logWorkout = useMutation({
    mutationFn: async (data: { workoutType: string; exercises: string; duration: number; intensity: string }) => {
      return apiRequest("POST", "/api/academy/workout", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/academy/stats"] });
      setActiveWorkout(null);
      setCompletedExercises([]);
      setWorkoutStarted(false);
    },
  });

  const workout = WORKOUT_PROGRAMS.find(w => w.id === activeWorkout);

  const toggleExercise = (name: string) => {
    setCompletedExercises(prev => 
      prev.includes(name) ? prev.filter(e => e !== name) : [...prev, name]
    );
  };

  const finishWorkout = () => {
    if (!workout) return;
    logWorkout.mutate({
      workoutType: workout.id,
      exercises: JSON.stringify(completedExercises),
      duration: 45,
      intensity: "moderate",
    });
  };

  if (activeWorkout && workout) {
    const progress = (completedExercises.length / workout.exercises.length) * 100;
    
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={() => setActiveWorkout(null)} className="text-[#d22]/60" data-testid="button-back-workouts">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest">
            {completedExercises.length} / {workout.exercises.length} Complete
          </div>
        </div>

        <div className="text-center mb-6">
          <workout.icon className="w-12 h-12 mx-auto text-[#d22] mb-2" />
          <h3 className="text-xl font-bold uppercase tracking-widest">{workout.name}</h3>
          <Progress value={progress} className="w-48 h-2 mx-auto mt-4" />
        </div>

        <div className="space-y-2">
          {workout.exercises.map((exercise, idx) => {
            const isCompleted = completedExercises.includes(exercise.name);
            return (
              <motion.div
                key={idx}
                className={`p-4 border cursor-pointer transition-colors ${
                  isCompleted 
                    ? "bg-green-900/30 border-green-500/50" 
                    : "bg-black/40 border-[#3a0000] hover:border-[#d22]/50"
                }`}
                style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                onClick={() => toggleExercise(exercise.name)}
                whileTap={{ scale: 0.98 }}
                data-testid={`exercise-${exercise.name.toLowerCase().replace(/\s/g, '-')}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[#d22]">{exercise.name}</div>
                    <div className="text-xs text-[#d22]/50">{exercise.muscle}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-[#d22]/80">{exercise.sets} x {exercise.reps}</div>
                    {isCompleted && <div className="text-xs text-green-500">DONE</div>}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {completedExercises.length === workout.exercises.length && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
            <Button
              onClick={finishWorkout}
              className="w-full bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]"
              disabled={logWorkout.isPending}
              data-testid="button-finish-workout"
            >
              <Award className="w-4 h-4 mr-2" /> Complete Workout
            </Button>
          </motion.div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <Dumbbell className="w-10 h-10 mx-auto text-[#d22]/60 mb-2" />
        <h3 className="text-lg font-bold uppercase tracking-widest">Physical Training</h3>
        <p className="text-xs text-[#d22]/50">Choose your protocol</p>
      </div>

      <div className="grid gap-4">
        {WORKOUT_PROGRAMS.map(program => {
          const Icon = program.icon;
          return (
            <motion.div
              key={program.id}
              className="bg-black/40 border border-[#3a0000] p-4 cursor-pointer hover:border-[#d22]/50 transition-colors"
              style={{ clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))" }}
              onClick={() => setActiveWorkout(program.id)}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              data-testid={`workout-${program.id}`}
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#d22]/10 border border-[#d22]/30">
                  <Icon className="w-6 h-6 text-[#d22]" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold tracking-widest">{program.name}</h4>
                  <p className="text-xs text-[#d22]/50">{program.description}</p>
                  <p className="text-[10px] text-[#d22]/40 mt-1">{program.exercises.length} exercises</p>
                </div>
                <ChevronRight className="w-5 h-5 text-[#d22]/40" />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function DetectiveSection() {
  const [activeCase, setActiveCase] = useState<string | null>(null);
  const [caseStarted, setCaseStarted] = useState(false);
  const [evidenceReviewed, setEvidenceReviewed] = useState<string[]>([]);
  
  const caseStudy = CASE_STUDIES.find(c => c.id === activeCase);

  const toggleEvidence = (item: string) => {
    setEvidenceReviewed(prev => 
      prev.includes(item) ? prev.filter(e => e !== item) : [...prev, item]
    );
  };

  const resetCase = () => {
    setActiveCase(null);
    setCaseStarted(false);
    setEvidenceReviewed([]);
  };

  if (activeCase && caseStudy) {
    const allEvidenceReviewed = evidenceReviewed.length === caseStudy.evidence.length;
    
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={resetCase} className="text-[#d22]/60" data-testid="button-back-cases">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>

        <div className="bg-black/40 border border-[#3a0000] p-6" style={{ clipPath: "polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))" }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold uppercase tracking-widest">{caseStudy.title}</h3>
            <span className={`text-[10px] px-2 py-1 border ${
              caseStudy.difficulty === "EXPERT" ? "border-[#d22] text-[#d22]" :
              caseStudy.difficulty === "HARD" ? "border-yellow-500 text-yellow-500" :
              "border-green-500 text-green-500"
            }`}>{caseStudy.difficulty}</span>
          </div>

          <p className="text-[#d22]/80 mb-6">{caseStudy.description}</p>

          {caseStarted ? (
            <>
              <div className="mb-6">
                <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-3">
                  Review Evidence ({evidenceReviewed.length}/{caseStudy.evidence.length})
                </div>
                <div className="space-y-2">
                  {caseStudy.evidence.map((item, idx) => {
                    const isReviewed = evidenceReviewed.includes(item);
                    return (
                      <motion.div 
                        key={idx} 
                        className={`flex items-center gap-2 p-3 border cursor-pointer transition-colors ${
                          isReviewed 
                            ? "bg-green-900/30 border-green-500/50" 
                            : "bg-black/40 border-[#3a0000] hover:border-[#d22]/50"
                        }`}
                        onClick={() => toggleEvidence(item)}
                        whileTap={{ scale: 0.98 }}
                        data-testid={`evidence-${idx}`}
                      >
                        <div className={`w-2 h-2 ${isReviewed ? "bg-green-500" : "bg-[#d22]"}`} />
                        <span className="text-sm text-[#d22]/70">{item}</span>
                        {isReviewed && <span className="ml-auto text-xs text-green-500">ANALYZED</span>}
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {allEvidenceReviewed && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-green-900/20 border border-green-500/50 mb-4"
                >
                  <div className="text-green-500 font-bold mb-1">CASE ANALYSIS COMPLETE</div>
                  <div className="text-xs text-green-400/70">All evidence reviewed. Skills strengthened.</div>
                </motion.div>
              )}
            </>
          ) : (
            <div className="mb-6">
              <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-3">Available Evidence</div>
              <div className="space-y-2">
                {caseStudy.evidence.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-[#d22]/70">
                    <div className="w-2 h-2 bg-[#d22]" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-3">Skills Trained</div>
            <div className="flex flex-wrap gap-2">
              {caseStudy.skills.map((skill, idx) => (
                <span key={idx} className="text-xs px-2 py-1 bg-[#d22]/10 border border-[#d22]/30 text-[#d22]/70">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#3a0000]">
            {!caseStarted ? (
              <Button 
                onClick={() => setCaseStarted(true)}
                className="w-full bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]" 
                data-testid="button-start-case"
              >
                <Play className="w-4 h-4 mr-2" /> Begin Case Analysis
              </Button>
            ) : (
              <Button 
                onClick={resetCase}
                className="w-full bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]" 
                data-testid="button-close-case"
              >
                <ArrowLeft className="w-4 h-4 mr-2" /> Close Case
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <Brain className="w-10 h-10 mx-auto text-[#d22]/60 mb-2" />
        <h3 className="text-lg font-bold uppercase tracking-widest">Detective Academy</h3>
        <p className="text-xs text-[#d22]/50">Sharpen your investigative mind</p>
      </div>

      <div className="grid gap-4">
        {CASE_STUDIES.map(study => (
          <motion.div
            key={study.id}
            className="bg-black/40 border border-[#3a0000] p-4 cursor-pointer hover:border-[#d22]/50 transition-colors"
            style={{ clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))" }}
            onClick={() => setActiveCase(study.id)}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            data-testid={`case-${study.id}`}
          >
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold tracking-widest">{study.title}</h4>
              <span className={`text-[10px] px-2 py-0.5 border ${
                study.difficulty === "EXPERT" ? "border-[#d22] text-[#d22]" :
                study.difficulty === "HARD" ? "border-yellow-500 text-yellow-500" :
                "border-green-500 text-green-500"
              }`}>{study.difficulty}</span>
            </div>
            <p className="text-xs text-[#d22]/50">{study.description}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-[#3a0000]">
        <Link href="/rataalada">
          <Button variant="outline" className="w-full border-[#3a0000] text-[#d22]/70" data-testid="link-riddler-puzzles">
            <Skull className="w-4 h-4 mr-2" /> Riddler Puzzle Training
          </Button>
        </Link>
      </div>
    </div>
  );
}

function JournalSection() {
  const [newEntry, setNewEntry] = useState({ title: "", content: "", mood: "focused", category: "personal" });
  const [isWriting, setIsWriting] = useState(false);

  const { data: entries = [] } = useQuery<JournalEntry[]>({
    queryKey: ["/api/academy/journal"],
  });

  const saveEntry = useMutation({
    mutationFn: async (data: typeof newEntry) => {
      return apiRequest("POST", "/api/academy/journal", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/academy/journal"] });
      queryClient.invalidateQueries({ queryKey: ["/api/academy/stats"] });
      setNewEntry({ title: "", content: "", mood: "focused", category: "personal" });
      setIsWriting(false);
    },
  });

  if (isWriting) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setIsWriting(false)} className="text-[#d22]/60" data-testid="button-back-journal">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>

        <div className="text-center mb-4">
          <BookOpen className="w-10 h-10 mx-auto text-[#d22]/60 mb-2" />
          <h3 className="text-lg font-bold uppercase tracking-widest">New Entry</h3>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-2">Current Mood</div>
            <div className="flex flex-wrap gap-2">
              {MOODS.map(mood => {
                const Icon = mood.icon;
                const isSelected = newEntry.mood === mood.id;
                return (
                  <button
                    key={mood.id}
                    className={`flex items-center gap-2 px-3 py-2 border transition-colors ${
                      isSelected ? "bg-[#d22]/20 border-[#d22]" : "bg-black/40 border-[#3a0000] hover:border-[#d22]/50"
                    }`}
                    onClick={() => setNewEntry(prev => ({ ...prev, mood: mood.id }))}
                    data-testid={`mood-${mood.id}`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs">{mood.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-2">Title (optional)</div>
            <Input
              value={newEntry.title}
              onChange={e => setNewEntry(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Entry title..."
              className="bg-black/40 border-[#3a0000] text-[#d22] placeholder:text-[#d22]/30"
              data-testid="input-journal-title"
            />
          </div>

          <div>
            <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-2">Entry</div>
            <Textarea
              value={newEntry.content}
              onChange={e => setNewEntry(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Write your thoughts..."
              className="bg-black/40 border-[#3a0000] text-[#d22] placeholder:text-[#d22]/30 min-h-[200px]"
              data-testid="input-journal-content"
            />
          </div>

          <Button
            onClick={() => saveEntry.mutate(newEntry)}
            className="w-full bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]"
            disabled={!newEntry.content || saveEntry.isPending}
            data-testid="button-save-entry"
          >
            <Save className="w-4 h-4 mr-2" /> Save Entry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <BookOpen className="w-10 h-10 mx-auto text-[#d22]/60 mb-2" />
        <h3 className="text-lg font-bold uppercase tracking-widest">Kiano's Journal</h3>
        <p className="text-xs text-[#d22]/50">Document your evolution</p>
      </div>

      <Button
        onClick={() => setIsWriting(true)}
        className="w-full bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]"
        data-testid="button-new-entry"
      >
        <Plus className="w-4 h-4 mr-2" /> New Entry
      </Button>

      <ScrollArea className="h-[400px]">
        <div className="space-y-3 pr-4">
          {entries.length === 0 ? (
            <div className="text-center py-8 text-[#d22]/40">
              <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No entries yet. Start documenting your journey.</p>
            </div>
          ) : (
            entries.map(entry => {
              const mood = MOODS.find(m => m.id === entry.mood);
              const MoodIcon = mood?.icon || Target;
              return (
                <div
                  key={entry.id}
                  className="bg-black/40 border border-[#3a0000] p-4"
                  style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <MoodIcon className="w-4 h-4 text-[#d22]/60" />
                      <span className="text-xs text-[#d22]/50">{mood?.label}</span>
                    </div>
                    <span className="text-[10px] text-[#d22]/40">
                      {format(new Date(entry.createdAt), "MMM d, yyyy HH:mm")}
                    </span>
                  </div>
                  {entry.title && <h4 className="font-bold text-[#d22] mb-1">{entry.title}</h4>}
                  <p className="text-sm text-[#d22]/70 whitespace-pre-wrap">{entry.content}</p>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function ProtocolSection() {
  const today = format(new Date(), "yyyy-MM-dd");
  
  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <Clock className="w-10 h-10 mx-auto text-[#d22]/60 mb-2" />
        <h3 className="text-lg font-bold uppercase tracking-widest">Daily Protocol</h3>
        <p className="text-xs text-[#d22]/50">The nocturnal schedule</p>
      </div>

      <div className="bg-black/40 border border-[#3a0000] p-4" style={{ clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))" }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#d22]/60" />
            <span className="text-sm text-[#d22]/70">{format(new Date(), "EEEE, MMMM d")}</span>
          </div>
          <Moon className="w-4 h-4 text-[#d22]/40" />
        </div>

        <div className="space-y-4">
          <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest">Recommended Schedule</div>
          
          <div className="space-y-2">
            {[
              { time: "18:00", activity: "Wake / Light meal", icon: Moon },
              { time: "18:30", activity: "Physical training", icon: Dumbbell },
              { time: "20:00", activity: "Equipment check", icon: Shield },
              { time: "21:00", activity: "Intel review", icon: Brain },
              { time: "22:00", activity: "Patrol begins", icon: Eye },
              { time: "04:00", activity: "Patrol ends", icon: Target },
              { time: "04:30", activity: "Journal / Debrief", icon: BookOpen },
              { time: "05:00", activity: "Rest protocol", icon: Heart },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="flex items-center gap-4 p-2 border border-[#3a0000]/50">
                  <span className="text-sm font-mono text-[#d22]/60 w-12">{item.time}</span>
                  <Icon className="w-4 h-4 text-[#d22]/40" />
                  <span className="text-sm text-[#d22]/80">{item.activity}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="text-center text-[10px] text-[#d22]/40 uppercase tracking-wider">
        "I don't care what happens to me. I'm not afraid."
      </div>
    </div>
  );
}

export default function BatmanAcademy() {
  const { shutdown } = useAppContext();
  const [activeSection, setActiveSection] = useState<AcademySection>("overview");

  const { data: stats = { workouts: 0, entries: 0, training: 0 } } = useQuery<{ workouts: number; entries: number; training: number }>({
    queryKey: ["/api/academy/stats"],
  });

  const sections: { id: AcademySection; label: string; icon: any }[] = [
    { id: "overview", label: "Overview", icon: Shield },
    { id: "physical", label: "Physical", icon: Dumbbell },
    { id: "detective", label: "Detective", icon: Brain },
    { id: "journal", label: "Journal", icon: BookOpen },
    { id: "protocol", label: "Protocol", icon: Clock },
  ];

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono flex flex-col pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/95 backdrop-blur border-b border-[#3a0000] p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 border border-[#d22]/50 flex items-center justify-center bg-black/60" style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}>
              <Shield className="w-5 h-5 text-[#d22]" />
            </div>
            <div>
              <GlitchText text="Batman Academy" className="text-xl font-bold uppercase tracking-widest" />
              <p className="text-xs text-[#d22]/60">Become the Symbol</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="outline" size="sm" className="border-[#3a0000] text-[#d22]/70" data-testid="link-dashboard">
                <ArrowLeft className="w-4 h-4 mr-1" /> Dashboard
              </Button>
            </Link>
            <Button variant="outline" size="icon" onClick={shutdown} className="border-[#3a0000] text-[#d22]/70" data-testid="button-shutdown">
              <Power className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-6xl mx-auto w-full p-4">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {sections.map(section => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center gap-2 px-4 py-2 border whitespace-nowrap transition-colors ${
                  isActive 
                    ? "bg-[#d22]/20 border-[#d22] text-[#d22]" 
                    : "bg-black/40 border-[#3a0000] text-[#d22]/60 hover:border-[#d22]/50"
                }`}
                style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                data-testid={`tab-${section.id}`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-xs uppercase tracking-widest">{section.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {activeSection === "overview" && <OverviewSection stats={stats} />}
            {activeSection === "physical" && <PhysicalSection />}
            {activeSection === "detective" && <DetectiveSection />}
            {activeSection === "journal" && <JournalSection />}
            {activeSection === "protocol" && <ProtocolSection />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
