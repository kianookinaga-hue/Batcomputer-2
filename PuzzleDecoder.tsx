import { useCallback, useMemo } from "react";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { HelpCircle, ArrowLeft, Power, Lightbulb, CheckCircle, XCircle, RefreshCw, RotateCcw, Check, Save } from "lucide-react";
import { Link } from "wouter";
import { useAppContext } from "@/App";

interface Puzzle {
  id: string;
  question: string;
  hint: string;
  answer: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

const RIDDLER_PUZZLES: Puzzle[] = [
  { id: "R001", question: "I have cities, but no houses live there. I have mountains, but no trees grow there. I have water, but no fish swim there. I have roads, but no cars drive there. What am I?", hint: "Think about representations of the world.", answer: "MAP", difficulty: "EASY" },
  { id: "R002", question: "The more you take, the more you leave behind. What am I?", hint: "Think about walking.", answer: "FOOTSTEPS", difficulty: "EASY" },
  { id: "R003", question: "I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?", hint: "Sound bouncing back.", answer: "ECHO", difficulty: "MEDIUM" },
  { id: "R004", question: "What can travel around the world while staying in a corner?", hint: "Think about mail.", answer: "STAMP", difficulty: "EASY" },
  { id: "R005", question: "I am not alive, but I grow; I don't have lungs, but I need air; I don't have a mouth, but water kills me. What am I?", hint: "It's hot.", answer: "FIRE", difficulty: "MEDIUM" },
  { id: "R006", question: "What has keys but no locks, space but no room, and you can enter but can't go inside?", hint: "You're using one now.", answer: "KEYBOARD", difficulty: "MEDIUM" },
  { id: "R007", question: "I can be cracked, made, told, and played. What am I?", hint: "Something funny.", answer: "JOKE", difficulty: "HARD" },
  { id: "R008", question: "What comes once in a minute, twice in a moment, but never in a thousand years?", hint: "Look at the letters.", answer: "M", difficulty: "HARD" },
];

const ANAGRAM_WORDS = ["BATMAN", "GOTHAM", "RIDDLER", "PENGUIN", "JOKER", "CATWOMAN", "ORACLE", "JUSTICE"];

export default function PuzzleDecoder() {
  const { shutdown, riddlerSession, setRiddlerSession, resetRiddlerSession } = useAppContext();
  
  const selectedPuzzle = useMemo(() => 
    RIDDLER_PUZZLES.find(p => p.id === riddlerSession.selectedPuzzleId) || null,
    [riddlerSession.selectedPuzzleId]
  );

  const setActiveTab = useCallback((tab: "riddles" | "anagram" | "wordSearch") => {
    setRiddlerSession(prev => ({ ...prev, activeTab: tab }));
  }, [setRiddlerSession]);

  const selectPuzzle = useCallback((puzzleId: string) => {
    setRiddlerSession(prev => ({
      ...prev,
      selectedPuzzleId: puzzleId,
      userAnswer: "",
      showHint: false,
      result: null,
    }));
  }, [setRiddlerSession]);

  const generateAnagram = useCallback(() => {
    const word = ANAGRAM_WORDS[Math.floor(Math.random() * ANAGRAM_WORDS.length)];
    const shuffled = word.split('').sort(() => Math.random() - 0.5).join('');
    setRiddlerSession(prev => ({
      ...prev,
      anagramWord: shuffled,
      anagramInput: "",
      anagramResult: null,
    }));
  }, [setRiddlerSession]);

  const checkRiddleAnswer = useCallback(() => {
    if (!selectedPuzzle) return;
    const isCorrect = riddlerSession.userAnswer.toUpperCase().trim() === selectedPuzzle.answer;
    setRiddlerSession(prev => ({
      ...prev,
      result: isCorrect ? "correct" : "incorrect",
      solvedPuzzles: isCorrect && !prev.solvedPuzzles.includes(selectedPuzzle.id)
        ? [...prev.solvedPuzzles, selectedPuzzle.id]
        : prev.solvedPuzzles,
    }));
  }, [selectedPuzzle, riddlerSession.userAnswer, setRiddlerSession]);

  const checkAnagram = useCallback(() => {
    const isCorrect = ANAGRAM_WORDS.some(w => w === riddlerSession.anagramInput.toUpperCase().trim());
    setRiddlerSession(prev => ({ ...prev, anagramResult: isCorrect ? "correct" : "incorrect" }));
  }, [riddlerSession.anagramInput, setRiddlerSession]);

  const resetPuzzle = useCallback(() => {
    setRiddlerSession(prev => ({
      ...prev,
      userAnswer: "",
      result: null,
      showHint: false,
    }));
  }, [setRiddlerSession]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "EASY": return "bg-green-900/50 text-green-400 border-green-500";
      case "MEDIUM": return "bg-yellow-900/50 text-yellow-400 border-yellow-500";
      case "HARD": return "bg-red-900/50 text-red-400 border-red-500";
      default: return "";
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/95 backdrop-blur border-b border-[#3a0000] p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-8 h-8" />
            <div>
              <GlitchText text="Puzzle Decoder" className="text-xl font-bold uppercase tracking-widest" />
              <p className="text-xs text-[#d22]/60">RIDDLER ANALYSIS MODULE</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {riddlerSession.solvedPuzzles.length > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 bg-green-900/30 border border-green-500/50 text-green-400 text-xs" data-testid="text-solved-count">
                <Check className="w-3 h-3" />
                {riddlerSession.solvedPuzzles.length} SOLVED
              </div>
            )}
            <div className="flex items-center gap-1 px-2 py-1 bg-[#d22]/10 border border-[#d22]/30 text-[#d22]/70 text-xs" data-testid="text-auto-save">
              <Save className="w-3 h-3" />
              AUTO-SAVE
            </div>
            <Button variant="outline" size="icon" onClick={resetRiddlerSession} className="border-[#3a0000] text-[#d22]/70" title="Reset Session" data-testid="button-reset-session">
              <RotateCcw className="w-4 h-4" />
            </Button>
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

      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="flex gap-2 border-b border-[#3a0000] pb-2">
          <Button
            variant={riddlerSession.activeTab === "riddles" ? "default" : "outline"}
            onClick={() => setActiveTab("riddles")}
            className={riddlerSession.activeTab === "riddles" ? "bg-[#d22]/20 border-[#d22] text-[#d22]" : "border-[#3a0000] text-[#d22]/70"}
            data-testid="tab-riddles"
          >
            Riddles
          </Button>
          <Button
            variant={riddlerSession.activeTab === "anagram" ? "default" : "outline"}
            onClick={() => { setActiveTab("anagram"); if (!riddlerSession.anagramWord) generateAnagram(); }}
            className={riddlerSession.activeTab === "anagram" ? "bg-[#d22]/20 border-[#d22] text-[#d22]" : "border-[#3a0000] text-[#d22]/70"}
            data-testid="tab-anagram"
          >
            Anagram
          </Button>
        </div>

        {riddlerSession.activeTab === "riddles" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <TerminalCard title="Riddle Database">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {RIDDLER_PUZZLES.map((puzzle) => (
                      <div
                        key={puzzle.id}
                        onClick={() => selectPuzzle(puzzle.id)}
                        className={`p-3 border cursor-pointer transition-colors ${
                          selectedPuzzle?.id === puzzle.id
                            ? "border-[#d22] bg-[#d22]/10"
                            : "border-[#3a0000] hover:border-[#d22]/50"
                        }`}
                        data-testid={`puzzle-${puzzle.id}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{puzzle.id}</span>
                          <div className="flex items-center gap-1">
                            {riddlerSession.solvedPuzzles.includes(puzzle.id) && (
                              <CheckCircle className="w-4 h-4 text-green-400" />
                            )}
                            <Badge className={`${getDifficultyColor(puzzle.difficulty)} border text-[8px]`}>
                              {puzzle.difficulty}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-[10px] text-[#d22]/60 mt-1 line-clamp-2">
                          {puzzle.question.slice(0, 60)}...
                        </p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </TerminalCard>
            </div>

            <div className="lg:col-span-2">
              <TerminalCard title="Active Riddle">
                {selectedPuzzle ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{selectedPuzzle.id}</span>
                      <Badge className={`${getDifficultyColor(selectedPuzzle.difficulty)} border`}>
                        {selectedPuzzle.difficulty}
                      </Badge>
                    </div>

                    <div className="p-4 bg-black/30 border border-[#3a0000] text-sm italic">
                      "{selectedPuzzle.question}"
                    </div>

                    {riddlerSession.showHint && (
                      <div className="p-3 bg-yellow-900/20 border border-yellow-500/50 text-yellow-400 text-xs flex items-start gap-2">
                        <Lightbulb className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <span>{selectedPuzzle.hint}</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Input
                        value={riddlerSession.userAnswer}
                        onChange={(e) => setRiddlerSession(prev => ({ ...prev, userAnswer: e.target.value }))}
                        placeholder="Enter your answer..."
                        className="bg-black/50 border-[#3a0000] text-[#d22] uppercase"
                        onKeyDown={(e) => e.key === "Enter" && checkRiddleAnswer()}
                        data-testid="input-answer"
                      />
                      
                      {riddlerSession.result && (
                        <div className={`p-3 border flex items-center gap-2 ${
                          riddlerSession.result === "correct" 
                            ? "bg-green-900/20 border-green-500 text-green-400"
                            : "bg-red-900/20 border-red-500 text-red-400"
                        }`}>
                          {riddlerSession.result === "correct" ? (
                            <><CheckCircle className="w-4 h-4" /> CORRECT! The answer is {selectedPuzzle.answer}</>
                          ) : (
                            <><XCircle className="w-4 h-4" /> INCORRECT. Try again.</>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 flex-wrap">
                      <Button onClick={checkRiddleAnswer} className="bg-[#d22]/20 border border-[#d22] text-[#d22]" data-testid="button-submit">
                        Submit Answer
                      </Button>
                      <Button onClick={() => setRiddlerSession(prev => ({ ...prev, showHint: true }))} variant="outline" className="border-[#3a0000] text-[#d22]/70" disabled={riddlerSession.showHint} data-testid="button-hint">
                        <Lightbulb className="w-4 h-4 mr-2" /> Hint
                      </Button>
                      <Button onClick={resetPuzzle} variant="outline" className="border-[#3a0000] text-[#d22]/70" data-testid="button-reset">
                        <RefreshCw className="w-4 h-4 mr-2" /> Reset
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-[#d22]/40">
                    <HelpCircle className="w-16 h-16 mx-auto mb-4 opacity-40" />
                    <p className="text-sm">Select a riddle from the database to begin</p>
                  </div>
                )}
              </TerminalCard>
            </div>
          </div>
        )}

        {riddlerSession.activeTab === "anagram" && (
          <TerminalCard title="Anagram Challenge">
            <div className="space-y-6 max-w-md mx-auto text-center">
              <p className="text-sm text-[#d22]/60">Unscramble the letters to reveal the hidden word</p>
              
              <div className="p-6 bg-black/30 border border-[#3a0000]">
                <p className="text-4xl font-bold tracking-[0.5em]">{riddlerSession.anagramWord}</p>
              </div>

              <Input
                value={riddlerSession.anagramInput}
                onChange={(e) => setRiddlerSession(prev => ({ ...prev, anagramInput: e.target.value }))}
                placeholder="Enter your answer..."
                className="bg-black/50 border-[#3a0000] text-[#d22] uppercase text-center text-xl"
                onKeyDown={(e) => e.key === "Enter" && checkAnagram()}
                data-testid="input-anagram"
              />

              {riddlerSession.anagramResult && (
                <div className={`p-3 border flex items-center justify-center gap-2 ${
                  riddlerSession.anagramResult === "correct" 
                    ? "bg-green-900/20 border-green-500 text-green-400"
                    : "bg-red-900/20 border-red-500 text-red-400"
                }`}>
                  {riddlerSession.anagramResult === "correct" ? (
                    <><CheckCircle className="w-4 h-4" /> CORRECT!</>
                  ) : (
                    <><XCircle className="w-4 h-4" /> INCORRECT. Try again.</>
                  )}
                </div>
              )}

              <div className="flex gap-2 justify-center">
                <Button onClick={checkAnagram} className="bg-[#d22]/20 border border-[#d22] text-[#d22]" data-testid="button-check-anagram">
                  Check Answer
                </Button>
                <Button onClick={generateAnagram} variant="outline" className="border-[#3a0000] text-[#d22]/70" data-testid="button-new-anagram">
                  <RefreshCw className="w-4 h-4 mr-2" /> New Word
                </Button>
              </div>
            </div>
          </TerminalCard>
        )}

        <TerminalCard title="Progress">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">Riddles Solved: <span className="font-bold text-[#d22]">{riddlerSession.solvedPuzzles.length}</span> / {RIDDLER_PUZZLES.length}</p>
            </div>
            <div className="flex gap-1">
              {RIDDLER_PUZZLES.map((p) => (
                <div
                  key={p.id}
                  className={`w-3 h-3 border ${
                    riddlerSession.solvedPuzzles.includes(p.id)
                      ? "bg-green-500 border-green-400"
                      : "bg-transparent border-[#3a0000]"
                  }`}
                />
              ))}
            </div>
          </div>
        </TerminalCard>
      </main>
    </div>
  );
}
