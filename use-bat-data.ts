import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type InsertFieldLog, type InsertCaseFile } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

// ===== CITY WATCH =====
export function useCityWatch() {
  return useQuery({
    queryKey: [api.hnl.watch.path],
    queryFn: async () => {
      const res = await fetch(api.hnl.watch.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch city watch data");
      return api.hnl.watch.responses[200].parse(await res.json());
    },
    refetchInterval: 30000, // Refresh every 30s
  });
}

export function useCameras() {
  return useQuery({
    queryKey: [api.hnl.cameras.path],
    queryFn: async () => {
      const res = await fetch(api.hnl.cameras.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch camera feeds");
      return api.hnl.cameras.responses[200].parse(await res.json());
    },
    // Only fetch if needed, but we'll manage this in the UI logic mostly
    refetchInterval: 60000,
  });
}

// ===== FIELD LOGS =====
export function useFieldLogs(limit = 20) {
  return useQuery({
    queryKey: [api.fieldLogs.list.path, limit],
    queryFn: async () => {
      // Manually construct URL with query params since api.fieldLogs.list.path is just the base path
      const url = `${api.fieldLogs.list.path}?limit=${limit}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch field logs");
      return api.fieldLogs.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateFieldLog() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertFieldLog) => {
      const validated = api.fieldLogs.create.input.parse(data);
      const res = await fetch(api.fieldLogs.create.path, {
        method: api.fieldLogs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.fieldLogs.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create field log");
      }
      return api.fieldLogs.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.fieldLogs.list.path] });
      toast({
        title: "LOG_ENTRY_ADDED",
        description: "Field log has been encrypted and stored.",
        className: "bg-[#0b0b0b] border-[#d22] text-[#d22] font-mono",
      });
    },
    onError: (error) => {
      toast({
        title: "TRANSMISSION_ERROR",
        description: error.message,
        variant: "destructive",
        className: "bg-[#0b0b0b] border-[#d22] text-[#d22] font-mono",
      });
    }
  });
}

// ===== CASES =====
export function useCases(limit = 50) {
  return useQuery({
    queryKey: [api.cases.list.path, limit],
    queryFn: async () => {
      const url = `${api.cases.list.path}?limit=${limit}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch cases");
      return api.cases.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateCase() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertCaseFile) => {
      const validated = api.cases.create.input.parse(data);
      const res = await fetch(api.cases.create.path, {
        method: api.cases.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.cases.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create case file");
      }
      return api.cases.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.cases.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.summary.get.path] });
      toast({
        title: "CASE_FILE_INITIATED",
        description: "New case file has been opened.",
        className: "bg-[#0b0b0b] border-[#d22] text-[#d22] font-mono",
      });
    },
    onError: (error) => {
      toast({
        title: "SYSTEM_ERROR",
        description: error.message,
        variant: "destructive",
        className: "bg-[#0b0b0b] border-[#d22] text-[#d22] font-mono",
      });
    }
  });
}

// ===== SUMMARY =====
export function useSummary() {
  return useQuery({
    queryKey: [api.summary.get.path],
    queryFn: async () => {
      const res = await fetch(api.summary.get.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch summary data");
      return api.summary.get.responses[200].parse(await res.json());
    },
  });
}

// ===== CITY PULSE ALERTS =====
export interface PulseAlert {
  type: "weather" | "earthquake" | "tsunami" | "info";
  severity: "critical" | "warning" | "info";
  title: string;
  description?: string;
  time?: string;
  source: string;
}

export function useCityPulse() {
  return useQuery({
    queryKey: ["/api/pulse"],
    queryFn: async () => {
      const res = await fetch("/api/pulse", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch city pulse alerts");
      return res.json() as Promise<{ alerts: PulseAlert[]; lastUpdated: string }>;
    },
    refetchInterval: 120000, // Refresh every 2 minutes
  });
}

// ===== USGS EARTHQUAKES =====
export interface Earthquake {
  id: string;
  magnitude: number;
  place: string;
  time: string;
  depth: number;
  lat: number;
  lon: number;
  felt: number;
  alert: string | null;
  tsunami: boolean;
  url: string;
}

export function useEarthquakes(days = 7, minMag = 2.0) {
  return useQuery({
    queryKey: ["/api/earthquakes", days, minMag],
    queryFn: async () => {
      const res = await fetch(`/api/earthquakes?days=${days}&minmag=${minMag}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch earthquake data");
      return res.json() as Promise<{ earthquakes: Earthquake[]; count: number; lastUpdated: string }>;
    },
    refetchInterval: 300000, // Refresh every 5 minutes
  });
}

// ===== LIVE CRIMES (from Honolulu Open Data) =====
export function useLiveCrimes(limit = 20) {
  return useQuery({
    queryKey: [api.liveCrimes.list.path, limit],
    queryFn: async () => {
      const url = `${api.liveCrimes.list.path}?limit=${limit}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch live crime data");
      return api.liveCrimes.list.responses[200].parse(await res.json());
    },
    refetchInterval: 60000, // Refresh every 60 seconds
  });
}
