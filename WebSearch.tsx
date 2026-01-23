import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Globe, ExternalLink, AlertTriangle, Loader2, Power, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAppContext } from "@/App";

interface SearchResult {
  abstract: string | null;
  abstractSource: string | null;
  abstractUrl: string | null;
  answer: string | null;
  definition: string | null;
  definitionSource: string | null;
  heading: string | null;
  image: string | null;
  relatedTopics: { text: string; url: string }[];
  results: { title: string; url: string }[];
}

interface CityPulse {
  alerts: string[];
  lastUpdated: string;
}

export default function WebSearch() {
  const { shutdown } = useAppContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  const { data: searchResults, isLoading: searchLoading, error: searchError } = useQuery<SearchResult>({
    queryKey: ["/api/search", activeSearch],
    queryFn: async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(activeSearch)}`);
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: activeSearch.length > 0,
  });

  const { data: cityPulse, isLoading: pulseLoading } = useQuery<CityPulse>({
    queryKey: ["/api/pulse"],
    refetchInterval: 300000,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setActiveSearch(searchQuery.trim());
    }
  };

  const hasResults = searchResults && (
    searchResults.abstract ||
    searchResults.answer ||
    searchResults.definition ||
    searchResults.relatedTopics.length > 0 ||
    searchResults.results.length > 0
  );

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono p-4 pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/95 backdrop-blur border-b border-[#3a0000] pb-4 mb-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-8 h-8" />
            <div>
              <GlitchText text="Web Intelligence" className="text-xl font-bold uppercase tracking-widest" />
              <p className="text-xs text-[#d22]/60">BATCOMPUTER NETWORK ACCESS</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/gadgets">
              <Button variant="outline" size="sm" className="border-[#3a0000] text-[#d22]/70" data-testid="link-gadgets">
                <ArrowLeft className="w-4 h-4 mr-1" /> Gadgets
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm" className="border-[#3a0000] text-[#d22]/70" data-testid="link-dashboard">
                Dashboard
              </Button>
            </Link>
            <Button variant="outline" size="icon" onClick={shutdown} className="border-[#3a0000] text-[#d22]/70" data-testid="button-shutdown">
              <Power className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto space-y-6">
        <TerminalCard title="City Pulse" headerRight={<AlertTriangle className="w-4 h-4" />}>
          <div className="space-y-2">
            {pulseLoading ? (
              <div className="flex items-center gap-2 text-[#d22]/60">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Scanning alert feeds...</span>
              </div>
            ) : (
              <>
                {cityPulse?.alerts.map((alert, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 border border-[#3a0000] bg-[#1a0000]/30">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{alert}</span>
                  </div>
                ))}
                {cityPulse?.lastUpdated && (
                  <p className="text-[10px] text-[#d22]/40 text-right">
                    Last updated: {new Date(cityPulse.lastUpdated).toLocaleTimeString()}
                  </p>
                )}
              </>
            )}
          </div>
        </TerminalCard>

        <TerminalCard title="Intelligence Search" headerRight={<Search className="w-4 h-4" />}>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search the web..."
                className="flex-1 bg-[#0b0b0b] border-[#3a0000] text-[#d22] placeholder:text-[#d22]/40"
                data-testid="input-search"
              />
              <Button 
                type="submit" 
                disabled={searchLoading || !searchQuery.trim()}
                className="bg-[#3a0000] hover:bg-[#5a0000]"
                data-testid="button-search"
              >
                {searchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </div>
          </form>

          <AnimatePresence mode="wait">
            {searchLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-center py-8"
              >
                <div className="flex items-center gap-3">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="uppercase tracking-wider">Querying network...</span>
                </div>
              </motion.div>
            )}

            {searchError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 border border-red-900 bg-red-900/20 mt-4"
              >
                <span className="text-red-400">Search failed. Network interference detected.</span>
              </motion.div>
            )}

            {!searchLoading && activeSearch && hasResults && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 mt-4"
              >
                {searchResults.heading && (
                  <h3 className="text-lg font-bold uppercase tracking-wider border-b border-[#3a0000] pb-2">
                    {searchResults.heading}
                  </h3>
                )}

                {searchResults.answer && (
                  <div className="p-3 border border-[#d22]/50 bg-[#d22]/10">
                    <span className="text-xs text-[#d22]/60 uppercase">Direct Answer</span>
                    <p className="mt-1">{searchResults.answer}</p>
                  </div>
                )}

                {searchResults.abstract && (
                  <div className="p-3 border border-[#3a0000]">
                    <p className="text-sm leading-relaxed">{searchResults.abstract}</p>
                    {searchResults.abstractSource && searchResults.abstractUrl && (
                      <a
                        href={searchResults.abstractUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-xs text-[#d22]/70 hover:text-[#d22] transition-colors"
                      >
                        Source: {searchResults.abstractSource}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {searchResults.definition && (
                  <div className="p-3 border border-[#3a0000]">
                    <span className="text-xs text-[#d22]/60 uppercase">Definition</span>
                    <p className="mt-1 text-sm">{searchResults.definition}</p>
                    {searchResults.definitionSource && (
                      <span className="text-xs text-[#d22]/40">- {searchResults.definitionSource}</span>
                    )}
                  </div>
                )}

                {searchResults.relatedTopics.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs text-[#d22]/60 uppercase">Related Intel</span>
                    {searchResults.relatedTopics.map((topic, i) => (
                      <a
                        key={i}
                        href={topic.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-2 border border-[#3a0000] hover:border-[#d22]/50 hover:bg-[#3a0000]/20 transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          <ExternalLink className="w-3 h-3 mt-1 flex-shrink-0" />
                          <span className="text-sm">{topic.text}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                )}

                {searchResults.results.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs text-[#d22]/60 uppercase">Search Results</span>
                    {searchResults.results.map((result, i) => (
                      <a
                        key={i}
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-2 border border-[#3a0000] hover:border-[#d22]/50 hover:bg-[#3a0000]/20 transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          <Globe className="w-3 h-3 mt-1 flex-shrink-0" />
                          <span className="text-sm">{result.title}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {!searchLoading && activeSearch && !hasResults && !searchError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 border border-[#3a0000] mt-4 text-center"
              >
                <span className="text-[#d22]/60">No intelligence found for "{activeSearch}"</span>
                <p className="text-xs text-[#d22]/40 mt-1">Try a different search term</p>
              </motion.div>
            )}
          </AnimatePresence>
        </TerminalCard>

        <div className="text-center text-[10px] text-[#d22]/30 uppercase tracking-widest">
          Powered by DuckDuckGo Instant Answers
        </div>
      </main>
    </div>
  );
}
