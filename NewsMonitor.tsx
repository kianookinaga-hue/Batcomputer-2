import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { useAppContext } from "@/App";
import { ArrowLeft, Power, Newspaper, Search, Globe, RefreshCw, ExternalLink, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface NewsResult {
  title: string;
  snippet: string;
  url: string;
  source: string;
}

interface SearchResponse {
  results: NewsResult[];
  query: string;
}

export default function NewsMonitor() {
  const { shutdown } = useAppContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("crime");

  const categories = [
    { id: "crime", label: "Crime", query: "Honolulu crime news" },
    { id: "police", label: "Police", query: "Honolulu police department news" },
    { id: "emergency", label: "Emergency", query: "Hawaii emergency alerts" },
    { id: "breaking", label: "Breaking", query: "Hawaii breaking news today" },
    { id: "traffic", label: "Traffic", query: "Honolulu traffic accidents" },
  ];

  const searchMutation = useMutation({
    mutationFn: async (query: string): Promise<SearchResponse> => {
      const response = await apiRequest("POST", "/api/websearch", { query });
      return response.json();
    },
  });

  const { data: categoryData, isLoading: categoryLoading, refetch } = useQuery<SearchResponse>({
    queryKey: ["/api/websearch", activeCategory],
    queryFn: async () => {
      const category = categories.find(c => c.id === activeCategory);
      const response = await apiRequest("POST", "/api/websearch", { 
        query: category?.query || "Honolulu news" 
      });
      return response.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const handleSearch = () => {
    if (searchQuery.trim()) {
      searchMutation.mutate(searchQuery);
    }
  };

  const displayResults = searchMutation.data?.results || categoryData?.results || [];
  const isLoading = searchMutation.isPending || categoryLoading;

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono p-4 md:p-6 pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none" />

      <header className="mb-6 border-b-2 border-[#d22] pb-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#d22] flex items-center justify-center bg-black/50">
            <Newspaper className="w-6 h-6 text-[#d22]" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tighter uppercase">
              <GlitchText text="NEWS MONITOR" />
            </h1>
            <p className="text-xs text-[#d22]/60 uppercase tracking-widest">OSINT - Open Source Intelligence</p>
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
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <TerminalCard title="Categories">
            <div className="space-y-2">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    searchMutation.reset();
                  }}
                  className={`w-full p-3 text-left border transition-colors ${
                    activeCategory === cat.id 
                      ? "bg-[#d22]/20 border-[#d22] text-[#d22]" 
                      : "bg-[#3a0000]/20 border-[#3a0000] text-[#d22]/70 hover:bg-[#3a0000]/40"
                  }`}
                  data-testid={`category-${cat.id}`}
                >
                  <span className="text-sm uppercase font-bold">{cat.label}</span>
                </button>
              ))}
            </div>
          </TerminalCard>

          <TerminalCard title="Custom Search">
            <div className="space-y-3">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Search news..."
                className="bg-black/50 border-[#3a0000] text-[#d22] placeholder:text-[#d22]/30"
                data-testid="input-search"
              />
              <Button 
                onClick={handleSearch}
                disabled={!searchQuery.trim() || searchMutation.isPending}
                className="w-full bg-[#d22]/20 border border-[#d22] text-[#d22]"
                data-testid="button-search"
              >
                <Search className="w-4 h-4 mr-2" />
                Search Web
              </Button>
            </div>
          </TerminalCard>

          <TerminalCard title="Data Source">
            <div className="space-y-2 text-[10px] text-[#d22]/60">
              <div className="flex items-center gap-2">
                <Globe className="w-3 h-3" />
                <span>DuckDuckGo Search API</span>
              </div>
              <p>Real-time web scraping for open source intelligence gathering. No API keys required.</p>
            </div>
          </TerminalCard>
        </div>

        <div className="lg:col-span-3">
          <TerminalCard 
            title={searchMutation.data ? `Search: "${searchMutation.data.query}"` : `${categories.find(c => c.id === activeCategory)?.label} News`}
            headerRight={
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refetch()} 
                disabled={isLoading}
                className="border-[#3a0000] text-[#d22]/70"
                data-testid="button-refresh"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            }
          >
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-[#d22]/50" />
                  <p className="text-sm text-[#d22]/50">Scanning sources...</p>
                </div>
              </div>
            ) : displayResults.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 text-[#d22]/30" />
                  <p className="text-sm text-[#d22]/50">No results found</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {displayResults.map((result, i) => (
                  <div 
                    key={i}
                    className="p-4 bg-[#3a0000]/20 border border-[#3a0000] hover:bg-[#3a0000]/30 transition-colors"
                    data-testid={`news-result-${i}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="text-sm font-bold uppercase mb-2 text-[#d22]">
                          {result.title}
                        </h3>
                        <p className="text-xs text-[#d22]/70 mb-2 line-clamp-2">
                          {result.snippet}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-[#d22]/50">
                          <Globe className="w-3 h-3" />
                          <span>{result.source || new URL(result.url).hostname}</span>
                        </div>
                      </div>
                      <a 
                        href={result.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 border border-[#3a0000] hover:bg-[#3a0000]/40 transition-colors"
                        data-testid={`link-result-${i}`}
                      >
                        <ExternalLink className="w-4 h-4 text-[#d22]/70" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TerminalCard>
        </div>
      </div>
    </div>
  );
}
