import { storage } from "../../storage";
import type { FieldLog, CaseFile, SummaryData } from "@shared/schema";
import OpenAI from "openai";
import { randomBytes } from "crypto";

export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const HONOLULU_CAMERAS = [
  { id: 1, name: "Waikiki Beach Marriott", type: "beach", status: "ONLINE" },
  { id: 2, name: "Sheraton Waikiki", type: "beach", status: "ONLINE" },
  { id: 3, name: "Park Shore Waikiki 4K", type: "beach", status: "ONLINE" },
  { id: 4, name: "Kahala Resort Oahu", type: "resort", status: "ONLINE" },
  { id: 5, name: "Pipeline North Shore", type: "surf", status: "ONLINE" },
  { id: 6, name: "Maui Ka'anapali Beach", type: "beach", status: "ONLINE" },
  { id: 7, name: "Napili Kai Resort", type: "resort", status: "ONLINE" },
  { id: 8, name: "Wailea Beach Maui", type: "beach", status: "ONLINE" },
  { id: 9, name: "Napili Sunset Resort", type: "resort", status: "ONLINE" },
  { id: 10, name: "Honolulu Harbor", type: "harbor", status: "ONLINE" },
];

export async function getFieldLogs(limit: number = 10): Promise<ToolResult> {
  try {
    const logs = await storage.getFieldLogs(Math.min(limit, 50));
    return { success: true, data: logs };
  } catch (error) {
    return { success: false, error: "Failed to fetch field logs" };
  }
}

export async function createFieldLog(location: string, text: string): Promise<ToolResult> {
  try {
    if (!location || !text) {
      return { success: false, error: "Location and text are required" };
    }
    const log = await storage.createFieldLog({ 
      location: location.slice(0, 100), 
      text: text.slice(0, 500) 
    });
    return { success: true, data: log };
  } catch (error) {
    return { success: false, error: "Failed to create field log" };
  }
}

export async function getCaseFiles(limit: number = 10): Promise<ToolResult> {
  try {
    const cases = await storage.getCaseFiles(Math.min(limit, 50));
    return { success: true, data: cases };
  } catch (error) {
    return { success: false, error: "Failed to fetch case files" };
  }
}

export async function createCaseFile(data: {
  caseId: string;
  crimeType: string;
  status: string;
  date: string;
  location: string;
  source?: string;
  notes?: string;
}): Promise<ToolResult> {
  try {
    if (!data.caseId || !data.crimeType || !data.status || !data.date || !data.location) {
      return { success: false, error: "caseId, crimeType, status, date, and location are required" };
    }
    const caseFile = await storage.createCaseFile({
      caseId: data.caseId.slice(0, 20),
      crimeType: data.crimeType.slice(0, 50),
      status: data.status.slice(0, 20),
      date: data.date.slice(0, 20),
      location: data.location.slice(0, 100),
      source: data.source?.slice(0, 100),
      notes: data.notes?.slice(0, 500),
    });
    return { success: true, data: caseFile };
  } catch (error) {
    return { success: false, error: "Failed to create case file" };
  }
}

export async function getSummaryStats(): Promise<ToolResult> {
  try {
    const stats = await storage.getSummaryStats();
    return { success: true, data: stats };
  } catch (error) {
    return { success: false, error: "Failed to fetch summary stats" };
  }
}

export async function getCityWatchStatus(): Promise<ToolResult> {
  try {
    const LAT = 21.3069;
    const LON = -157.8583;
    const now = new Date();
    const localHour = (now.getUTCHours() - 10 + 24) % 24;

    let temp_c: number | null = null;
    let wind_kmh: number | null = null;
    let conditions = "Unknown";

    try {
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current_weather=true`;
      const response = await fetch(weatherUrl);
      if (response.ok) {
        const data = await response.json();
        const w = data.current_weather || {};
        temp_c = w.temperature ?? null;
        wind_kmh = w.windspeed ?? null;
        const weatherCode = w.weathercode ?? 0;
        if (weatherCode >= 80) conditions = "Heavy Rain/Showers";
        else if (weatherCode >= 60) conditions = "Rain";
        else if (weatherCode >= 45) conditions = "Fog";
        else if (weatherCode >= 3) conditions = "Cloudy";
        else conditions = "Clear";
      }
    } catch { }

    let risk = "NORMAL";
    if (localHour >= 21 || localHour <= 4) risk = "ELEVATED";
    if (wind_kmh !== null && wind_kmh > 20) risk = "ELEVATED";

    return {
      success: true,
      data: {
        city: "Honolulu",
        localHour,
        temperature_c: temp_c,
        wind_kmh,
        conditions,
        riskLevel: risk,
      }
    };
  } catch (error) {
    return { success: false, error: "Failed to fetch city watch status" };
  }
}

export function getCameraStatus(): ToolResult {
  return { success: true, data: HONOLULU_CAMERAS };
}

export async function webSearch(query: string): Promise<ToolResult> {
  try {
    if (!query || query.length < 2) {
      return { success: false, error: "Search query is required" };
    }

    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const response = await fetch(searchUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });

    if (!response.ok) {
      return { success: false, error: "Search request failed" };
    }

    const html = await response.text();
    
    const results: { title: string; snippet: string; url: string }[] = [];
    const resultRegex = /<a class="result__a"[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>[\s\S]*?<a class="result__snippet"[^>]*>([^<]*)</g;
    let match;
    
    while ((match = resultRegex.exec(html)) !== null && results.length < 5) {
      const url = match[1].replace(/\/l\/\?uddg=/, '').split('&')[0];
      results.push({
        title: match[2].trim(),
        snippet: match[3].trim(),
        url: decodeURIComponent(url)
      });
    }

    if (results.length === 0) {
      const simpleRegex = /<a class="result__url"[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g;
      while ((match = simpleRegex.exec(html)) !== null && results.length < 5) {
        results.push({
          title: match[2].trim(),
          snippet: "",
          url: match[1]
        });
      }
    }

    return { 
      success: true, 
      data: { 
        query, 
        results,
        message: results.length > 0 ? `Found ${results.length} results` : "No results found"
      } 
    };
  } catch (error) {
    return { success: false, error: "Web search failed" };
  }
}

export async function imageSearch(query: string, count: number = 4): Promise<ToolResult> {
  try {
    if (!query || query.length < 2) {
      return { success: false, error: "Search query is required" };
    }

    const searchUrl = `https://api.qwant.com/v3/search/images?count=${Math.min(count, 10)}&q=${encodeURIComponent(query)}&t=images&safesearch=1&locale=en_US&device=desktop`;
    const response = await fetch(searchUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      const ddgUrl = `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images&format=json`;
      const ddgResponse = await fetch(ddgUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" }
      });
      
      if (!ddgResponse.ok) {
        return { 
          success: true, 
          data: { 
            query, 
            images: [],
            message: "Image search unavailable - use text search instead"
          } 
        };
      }
    }

    const data = await response.json();
    const items = data?.data?.result?.items || [];
    
    const images = items.slice(0, count).map((item: { media: string; title: string; url: string; width: number; height: number }) => ({
      url: item.media || item.url,
      title: item.title || "Image",
      source: item.url,
      width: item.width,
      height: item.height
    }));

    return { 
      success: true, 
      data: { 
        query, 
        images,
        message: images.length > 0 ? `Found ${images.length} images` : "No images found"
      } 
    };
  } catch (error) {
    return { 
      success: true, 
      data: { 
        query, 
        images: [],
        message: "Image search failed - proceeding without images"
      } 
    };
  }
}

// ===== NEW ENHANCED CAPABILITIES =====

// Real-time weather alerts from NOAA
export async function getWeatherAlerts(): Promise<ToolResult> {
  try {
    const response = await fetch("https://api.weather.gov/alerts/active?area=HI", {
      headers: { "User-Agent": "Batcomputer/1.0" }
    });
    
    if (!response.ok) {
      return { success: false, error: "Failed to fetch weather alerts" };
    }
    
    const data = await response.json();
    const alerts = (data.features || []).slice(0, 10).map((f: { properties: { event: string; headline: string; severity: string; urgency: string; areaDesc: string; effective: string; expires: string } }) => ({
      event: f.properties.event,
      headline: f.properties.headline,
      severity: f.properties.severity,
      urgency: f.properties.urgency,
      areas: f.properties.areaDesc,
      effective: f.properties.effective,
      expires: f.properties.expires
    }));
    
    return {
      success: true,
      data: {
        alertCount: alerts.length,
        alerts,
        message: alerts.length > 0 ? `${alerts.length} active weather alert(s) for Hawaii` : "No active weather alerts"
      }
    };
  } catch (error) {
    return { success: false, error: "Weather alert service unavailable" };
  }
}

// USGS Earthquake data for Hawaii
export async function getEarthquakeData(minMagnitude: number = 2.0): Promise<ToolResult> {
  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startTime = weekAgo.toISOString().split("T")[0];
    
    const url = `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${startTime}&minmagnitude=${minMagnitude}&minlatitude=18&maxlatitude=23&minlongitude=-161&maxlongitude=-154`;
    const response = await fetch(url);
    
    if (!response.ok) {
      return { success: false, error: "Failed to fetch earthquake data" };
    }
    
    const data = await response.json();
    const quakes = (data.features || []).slice(0, 15).map((f: { properties: { mag: number; place: string; time: number; alert: string; tsunami: number }; geometry: { coordinates: number[] } }) => ({
      magnitude: f.properties.mag,
      location: f.properties.place,
      time: new Date(f.properties.time).toISOString(),
      depth: f.geometry.coordinates[2],
      alert: f.properties.alert,
      tsunami: f.properties.tsunami === 1
    }));
    
    return {
      success: true,
      data: {
        count: quakes.length,
        earthquakes: quakes,
        period: "Last 7 days",
        minMagnitude,
        message: quakes.length > 0 ? `${quakes.length} earthquakes M${minMagnitude}+ in Hawaii region` : "No significant seismic activity"
      }
    };
  } catch (error) {
    return { success: false, error: "Earthquake data service unavailable" };
  }
}

// Tide information for Hawaii
export async function getTideInfo(station: string = "1612340"): Promise<ToolResult> {
  try {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const beginDate = now.toISOString().split("T")[0].replace(/-/g, "");
    const endDate = tomorrow.toISOString().split("T")[0].replace(/-/g, "");
    
    const STATIONS: Record<string, string> = {
      "1612340": "Honolulu Harbor",
      "1615680": "Kahului Harbor (Maui)",
      "1617760": "Hilo Bay (Big Island)",
      "1611400": "Nawiliwili Harbor (Kauai)"
    };
    
    const url = `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${beginDate}&end_date=${endDate}&station=${station}&product=predictions&datum=MLLW&units=english&time_zone=lst_ldt&application=Batcomputer&format=json`;
    const response = await fetch(url);
    
    if (!response.ok) {
      return { success: false, error: "Tide data unavailable" };
    }
    
    const data = await response.json();
    const predictions = (data.predictions || []).filter((_: unknown, i: number) => i % 6 === 0).slice(0, 24).map((p: { t: string; v: string }) => ({
      time: p.t,
      height: parseFloat(p.v)
    }));
    
    return {
      success: true,
      data: {
        station: STATIONS[station] || station,
        predictions,
        units: "feet (MLLW datum)",
        message: `Tide predictions for ${STATIONS[station] || station}`
      }
    };
  } catch (error) {
    return { success: false, error: "Tide data service unavailable" };
  }
}

// License plate lookup (free public data)
export async function lookupLicensePlate(plate: string, state: string = "HI"): Promise<ToolResult> {
  try {
    if (!plate || plate.length < 2) {
      return { success: false, error: "Valid license plate number required" };
    }
    
    // Search for vehicle info using free web search
    const query = `${plate} ${state} vehicle registration`;
    const searchResult = await webSearch(query);
    
    return {
      success: true,
      data: {
        plate: plate.toUpperCase(),
        state,
        searchResults: searchResult.data,
        note: "Use official DMV or law enforcement channels for authoritative vehicle information. This search provides publicly available data only.",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return { success: false, error: "Plate lookup failed" };
  }
}

// Address lookup
export async function lookupAddress(address: string): Promise<ToolResult> {
  try {
    if (!address || address.length < 5) {
      return { success: false, error: "Valid address required" };
    }
    
    // Use Nominatim for geocoding (free, no API key needed)
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address + ", Hawaii")}&format=json&limit=1&addressdetails=1`;
    const response = await fetch(url, {
      headers: { "User-Agent": "Batcomputer/1.0" }
    });
    
    if (!response.ok) {
      return { success: false, error: "Address lookup failed" };
    }
    
    const data = await response.json();
    
    if (data.length === 0) {
      return { success: true, data: { message: "Address not found", address } };
    }
    
    const result = data[0];
    return {
      success: true,
      data: {
        address: result.display_name,
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        type: result.type,
        details: result.address,
        osmLink: `https://www.openstreetmap.org/?mlat=${result.lat}&mlon=${result.lon}&zoom=17`
      }
    };
  } catch (error) {
    return { success: false, error: "Address lookup service unavailable" };
  }
}

// Person search (public records)
export async function searchPerson(name: string): Promise<ToolResult> {
  try {
    if (!name || name.length < 2) {
      return { success: false, error: "Name is required" };
    }
    
    // Search using web search for public info
    const query = `"${name}" Honolulu Hawaii`;
    const searchResult = await webSearch(query);
    
    return {
      success: true,
      data: {
        searchedName: name,
        results: searchResult.data,
        disclaimer: "This search returns publicly available information only. For official background checks, use authorized law enforcement databases.",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return { success: false, error: "Person search failed" };
  }
}

// Business lookup
export async function lookupBusiness(name: string): Promise<ToolResult> {
  try {
    if (!name || name.length < 2) {
      return { success: false, error: "Business name is required" };
    }
    
    const query = `"${name}" business Honolulu Hawaii`;
    const searchResult = await webSearch(query);
    
    return {
      success: true,
      data: {
        businessName: name,
        results: searchResult.data,
        tip: "For official business registration info, check Hawaii DCCA (cca.hawaii.gov)",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return { success: false, error: "Business lookup failed" };
  }
}

// Distance calculator using Haversine
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): ToolResult {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = R * c;
  const distanceMiles = distanceKm * 0.621371;
  
  return {
    success: true,
    data: {
      point1: { latitude: lat1, longitude: lon1 },
      point2: { latitude: lat2, longitude: lon2 },
      distanceKm: Math.round(distanceKm * 100) / 100,
      distanceMiles: Math.round(distanceMiles * 100) / 100,
      distanceNauticalMiles: Math.round(distanceKm * 0.539957 * 100) / 100
    }
  };
}

// NATO phonetic alphabet converter
export function toPhoneticAlphabet(text: string): ToolResult {
  const PHONETIC: Record<string, string> = {
    A: "Alpha", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo",
    F: "Foxtrot", G: "Golf", H: "Hotel", I: "India", J: "Juliet",
    K: "Kilo", L: "Lima", M: "Mike", N: "November", O: "Oscar",
    P: "Papa", Q: "Quebec", R: "Romeo", S: "Sierra", T: "Tango",
    U: "Uniform", V: "Victor", W: "Whiskey", X: "X-ray", Y: "Yankee",
    Z: "Zulu", "0": "Zero", "1": "One", "2": "Two", "3": "Three",
    "4": "Four", "5": "Five", "6": "Six", "7": "Seven", "8": "Eight", "9": "Niner"
  };
  
  const result = text.toUpperCase().split("").map(char => 
    PHONETIC[char] || (char === " " ? "-" : char)
  ).join(" ");
  
  return {
    success: true,
    data: {
      original: text,
      phonetic: result,
      format: "NATO Phonetic Alphabet"
    }
  };
}

// Police radio codes reference
export function getRadioCodes(codeType: string = "10-codes"): ToolResult {
  const TEN_CODES: Record<string, string> = {
    "10-1": "Receiving Poorly", "10-2": "Receiving Well",
    "10-3": "Stop Transmitting", "10-4": "Acknowledged/OK",
    "10-5": "Relay Message", "10-6": "Busy/Stand By",
    "10-7": "Out of Service", "10-8": "In Service",
    "10-9": "Repeat Message", "10-10": "Negative/Fight in Progress",
    "10-11": "Dog Case", "10-12": "Stand By",
    "10-13": "Weather/Road Report", "10-14": "Report of Prowler",
    "10-15": "Civil Disturbance", "10-16": "Domestic Problem",
    "10-17": "Meet Complainant", "10-18": "Quickly",
    "10-19": "Return to Station", "10-20": "Location",
    "10-21": "Call by Phone", "10-22": "Disregard",
    "10-23": "Arrived at Scene", "10-24": "Assignment Completed",
    "10-25": "Report in Person", "10-27": "License Check",
    "10-28": "Vehicle Registration", "10-29": "Check for Warrants",
    "10-31": "Crime in Progress", "10-32": "Man with Gun",
    "10-33": "Emergency", "10-34": "Riot",
    "10-35": "Major Crime Alert", "10-36": "Correct Time",
    "10-37": "Suspicious Vehicle", "10-38": "Stopping Suspicious Vehicle",
    "10-39": "Urgent - Lights/Siren", "10-40": "Silent Run",
    "10-50": "Traffic Accident", "10-51": "Wrecker Needed",
    "10-52": "Ambulance Needed", "10-53": "Road Blocked",
    "10-54": "Livestock on Highway", "10-55": "Intoxicated Driver",
    "10-56": "Intoxicated Pedestrian", "10-57": "Hit and Run",
    "10-59": "Convoy or Escort", "10-60": "Squad in Vicinity",
    "10-62": "Reply to Message", "10-63": "Prepare to Copy",
    "10-64": "Message for Local Delivery", "10-65": "Net Message",
    "10-66": "Message Cancellation", "10-67": "Clear for Net Message",
    "10-70": "Fire Alarm", "10-71": "Advise Nature of Fire",
    "10-72": "Report Progress on Fire", "10-73": "Smoke Report",
    "10-74": "Negative", "10-75": "In Contact with...",
    "10-77": "ETA", "10-80": "Chase in Progress",
    "10-81": "Breathalyzer Report", "10-82": "Reserve Lodging",
    "10-91": "Pick Up Prisoner", "10-94": "Drag Racing",
    "10-97": "Check Signal", "10-98": "Prison/Jail Break",
    "10-99": "Wanted/Stolen Indicated"
  };
  
  const SIGNAL_CODES: Record<string, string> = {
    "Code 1": "Acknowledge Call", "Code 2": "Urgent",
    "Code 3": "Emergency/Lights & Siren", "Code 4": "No Further Assistance Needed",
    "Code 5": "Stakeout", "Code 6": "Out of Car for Investigation",
    "Code 7": "Meal Break", "Code 8": "Restroom Break",
    "Code 10": "Bomb Threat", "Code 20": "Assist Officer",
    "Code 30": "Officer Needs Help", "187": "Homicide",
    "211": "Robbery", "245": "Assault with Deadly Weapon",
    "459": "Burglary", "484": "Theft", "487": "Grand Theft",
    "502": "Drunk Driving", "594": "Malicious Mischief", "647": "Suspicious Person"
  };
  
  return {
    success: true,
    data: {
      codeType,
      codes: codeType === "signal" ? SIGNAL_CODES : TEN_CODES,
      note: "Radio codes vary by jurisdiction. These are common reference codes."
    }
  };
}

// Hawaii criminal code references
export function getHawaiiPenalCode(offense: string): ToolResult {
  const CODES: Record<string, { code: string; offense: string; class: string; penalty: string }> = {
    assault: { code: "HRS 707-711", offense: "Assault in the Second Degree", class: "Class C Felony", penalty: "Up to 5 years" },
    "assault 3": { code: "HRS 707-712", offense: "Assault in the Third Degree", class: "Misdemeanor", penalty: "Up to 1 year" },
    murder: { code: "HRS 707-701", offense: "Murder in the First Degree", class: "Class A Felony", penalty: "Life imprisonment" },
    manslaughter: { code: "HRS 707-702", offense: "Manslaughter", class: "Class B Felony", penalty: "Up to 10 years" },
    burglary: { code: "HRS 708-810", offense: "Burglary in the First Degree", class: "Class B Felony", penalty: "Up to 10 years" },
    "burglary 2": { code: "HRS 708-811", offense: "Burglary in the Second Degree", class: "Class C Felony", penalty: "Up to 5 years" },
    robbery: { code: "HRS 708-840", offense: "Robbery in the First Degree", class: "Class A Felony", penalty: "Up to 20 years" },
    theft: { code: "HRS 708-830.5", offense: "Theft in the First Degree", class: "Class B Felony", penalty: "Up to 10 years" },
    "theft 2": { code: "HRS 708-831", offense: "Theft in the Second Degree", class: "Class C Felony", penalty: "Up to 5 years" },
    trespass: { code: "HRS 708-814", offense: "Criminal Trespass in the First Degree", class: "Misdemeanor", penalty: "Up to 1 year" },
    drugs: { code: "HRS 712-1243", offense: "Promoting a Dangerous Drug", class: "Varies", penalty: "Depends on amount/type" },
    dui: { code: "HRS 291E-61", offense: "Operating Vehicle Under Influence", class: "Petty Misdemeanor to Felony", penalty: "Varies by offense" },
    "property damage": { code: "HRS 708-820", offense: "Criminal Property Damage", class: "Varies", penalty: "Depends on value" }
  };
  
  const key = offense.toLowerCase();
  const match = Object.entries(CODES).find(([k]) => key.includes(k));
  
  if (match) {
    return { success: true, data: { ...match[1], searched: offense } };
  }
  
  return {
    success: true,
    data: {
      searched: offense,
      allCodes: Object.values(CODES),
      message: "Showing common Hawaii Revised Statutes. For specific offenses, consult HRS directly."
    }
  };
}

// Morse code translator
export function translateMorse(input: string, direction: string = "to_morse"): ToolResult {
  const MORSE: Record<string, string> = {
    A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.",
    G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..",
    M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
    S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
    Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---",
    "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...",
    "8": "---..", "9": "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..",
    " ": "/"
  };
  
  const REVERSE: Record<string, string> = Object.fromEntries(
    Object.entries(MORSE).map(([k, v]) => [v, k])
  );
  
  let result: string;
  if (direction === "to_morse") {
    result = input.toUpperCase().split("").map(c => MORSE[c] || c).join(" ");
  } else {
    result = input.split(" ").map(code => REVERSE[code] || code).join("");
  }
  
  return {
    success: true,
    data: {
      input,
      output: result,
      direction: direction === "to_morse" ? "Text to Morse" : "Morse to Text"
    }
  };
}

// Time zone converter
export function convertTimeZone(time: string, fromZone: string = "HST", toZone: string = "UTC"): ToolResult {
  const OFFSETS: Record<string, number> = {
    HST: -10, HAST: -10, HDT: -9, PST: -8, PDT: -7, MST: -7, MDT: -6,
    CST: -6, CDT: -5, EST: -5, EDT: -4, UTC: 0, GMT: 0, JST: 9
  };
  
  const fromOffset = OFFSETS[fromZone.toUpperCase()] ?? 0;
  const toOffset = OFFSETS[toZone.toUpperCase()] ?? 0;
  
  const [hours, minutes] = time.split(":").map(Number);
  let newHours = hours - fromOffset + toOffset;
  
  let dayChange = "";
  if (newHours >= 24) {
    newHours -= 24;
    dayChange = " (next day)";
  } else if (newHours < 0) {
    newHours += 24;
    dayChange = " (previous day)";
  }
  
  const result = `${String(newHours).padStart(2, "0")}:${String(minutes || 0).padStart(2, "0")}`;
  
  return {
    success: true,
    data: {
      original: `${time} ${fromZone}`,
      converted: `${result} ${toZone}${dayChange}`,
      difference: `${toOffset - fromOffset} hours`
    }
  };
}

// Generate cryptographically secure random codes using Node.js crypto
export function generateSecureCode(length: number = 8, type: string = "alphanumeric"): ToolResult {
  const CHARS: Record<string, string> = {
    numeric: "0123456789",
    alpha: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    alphanumeric: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
    hex: "0123456789ABCDEF",
    full: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%"
  };
  
  const safeLength = Math.max(1, Math.min(length || 8, 64));
  const charset = CHARS[type] || CHARS.alphanumeric;
  
  // Use cryptographically secure random bytes
  const bytes = randomBytes(safeLength);
  let code = "";
  for (let i = 0; i < safeLength; i++) {
    code += charset.charAt(bytes[i] % charset.length);
  }
  
  return {
    success: true,
    data: {
      code,
      length: code.length,
      type,
      cryptographicallySecure: true,
      timestamp: new Date().toISOString()
    }
  };
}

// Get current Honolulu time
export function getHonoluluTime(): ToolResult {
  const now = new Date();
  const honoluluTime = new Date(now.toLocaleString("en-US", { timeZone: "Pacific/Honolulu" }));
  const hour = honoluluTime.getHours();
  
  let period = "NIGHT";
  if (hour >= 5 && hour < 12) period = "MORNING";
  else if (hour >= 12 && hour < 17) period = "AFTERNOON";
  else if (hour >= 17 && hour < 21) period = "EVENING";
  
  return {
    success: true,
    data: {
      time: honoluluTime.toLocaleTimeString("en-US", { hour12: true }),
      date: honoluluTime.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      period,
      timezone: "HST (Hawaii Standard Time)",
      utcOffset: "-10:00"
    }
  };
}

export async function analyzeImage(imageUrl: string, analysisType: string = "general"): Promise<ToolResult> {
  try {
    if (!imageUrl) {
      return { success: false, error: "Image URL is required" };
    }

    const prompts: Record<string, string> = {
      general: "Analyze this image in detail. Describe what you see, any notable features, potential evidence, and anything relevant to crime investigation.",
      suspect: "Analyze this image for suspect identification. Describe the person's appearance, clothing, distinguishing features, estimated age, build, and any identifiable items.",
      scene: "Analyze this crime scene image. Identify potential evidence, points of entry/exit, environmental factors, and investigative leads.",
      vehicle: "Analyze this vehicle image. Identify make, model, color, license plate if visible, damage, and any distinguishing features.",
      evidence: "Analyze this evidence image. Describe the item, its condition, potential forensic value, and how it might relate to a crime."
    };

    const prompt = prompts[analysisType] || prompts.general;

    const response = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: imageUrl } }
          ]
        }
      ],
      max_tokens: 1000
    });

    return {
      success: true,
      data: {
        analysisType,
        analysis: response.choices[0]?.message?.content || "Analysis complete but no details extracted",
        confidence: "HIGH"
      }
    };
  } catch (error) {
    return { success: false, error: "Image analysis failed - ensure the image URL is accessible" };
  }
}

export async function getTrainingRecommendations(): Promise<ToolResult> {
  try {
    const records = await storage.getTrainingRecords(20);
    
    if (records.length === 0) {
      return {
        success: true,
        data: {
          recommendations: [
            { module: "reaction", priority: "HIGH", reason: "No training data - start with reaction time" },
            { module: "memory", priority: "HIGH", reason: "Build photographic memory skills" },
            { module: "observation", priority: "MEDIUM", reason: "Train surveillance detection" },
            { module: "tactical", priority: "MEDIUM", reason: "Develop strategic thinking" }
          ],
          overallAssessment: "RECRUIT STATUS - Begin training immediately"
        }
      };
    }

    const moduleStats: Record<string, { scores: number[], accuracies: number[] }> = {};
    
    for (const record of records) {
      if (!moduleStats[record.module]) {
        moduleStats[record.module] = { scores: [], accuracies: [] };
      }
      moduleStats[record.module].scores.push(record.score);
      if (record.accuracy !== null) {
        moduleStats[record.module].accuracies.push(record.accuracy);
      }
    }

    const recommendations: { module: string; priority: string; reason: string; avgScore?: number; avgAccuracy?: number }[] = [];
    
    for (const [module, stats] of Object.entries(moduleStats)) {
      const avgScore = Math.round(stats.scores.reduce((a, b) => a + b, 0) / stats.scores.length);
      const avgAccuracy = Math.round(stats.accuracies.reduce((a, b) => a + b, 0) / stats.accuracies.length);
      
      let priority = "LOW";
      let reason = "Performance acceptable";
      
      if (avgAccuracy < 50) {
        priority = "CRITICAL";
        reason = `Accuracy at ${avgAccuracy}% - needs immediate improvement`;
      } else if (avgAccuracy < 70) {
        priority = "HIGH";
        reason = `Accuracy at ${avgAccuracy}% - requires focused training`;
      } else if (avgAccuracy < 85) {
        priority = "MEDIUM";
        reason = `Accuracy at ${avgAccuracy}% - room for improvement`;
      }
      
      recommendations.push({ module, priority, reason, avgScore, avgAccuracy });
    }

    const missingModules = ["reaction", "memory", "observation", "tactical"].filter(m => !moduleStats[m]);
    for (const module of missingModules) {
      recommendations.push({ module, priority: "HIGH", reason: "Module not yet attempted" });
    }

    recommendations.sort((a, b) => {
      const priorityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      return (priorityOrder[a.priority as keyof typeof priorityOrder] || 3) - (priorityOrder[b.priority as keyof typeof priorityOrder] || 3);
    });

    return {
      success: true,
      data: {
        recommendations,
        totalSessions: records.length,
        overallAssessment: recommendations[0]?.priority === "CRITICAL" 
          ? "NEEDS IMPROVEMENT - Focus on weak areas"
          : recommendations[0]?.priority === "HIGH"
          ? "DEVELOPING - Continue training regimen"
          : "PROFICIENT - Maintain current performance"
      }
    };
  } catch (error) {
    return { success: false, error: "Failed to analyze training data" };
  }
}

export async function analyzeCrimePatterns(): Promise<ToolResult> {
  try {
    const cases = await storage.getCaseFiles(100);
    
    if (cases.length === 0) {
      return {
        success: true,
        data: {
          patterns: [],
          hotspots: [],
          trends: [],
          message: "No case data available for pattern analysis"
        }
      };
    }

    const crimeTypes: Record<string, number> = {};
    const locations: Record<string, number> = {};
    const statuses: Record<string, number> = {};
    
    for (const c of cases) {
      const crimeType = c.crimeType || "Unknown";
      const location = c.location || "Unknown";
      const status = c.status || "Unknown";
      crimeTypes[crimeType] = (crimeTypes[crimeType] || 0) + 1;
      locations[location] = (locations[location] || 0) + 1;
      statuses[status] = (statuses[status] || 0) + 1;
    }

    const topCrimeTypes = Object.entries(crimeTypes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([type, count]) => ({ type, count, percentage: Math.round((count / cases.length) * 100) }));

    const hotspots = Object.entries(locations)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([location, count]) => ({ location, incidents: count, riskLevel: count > 5 ? "HIGH" : count > 2 ? "MEDIUM" : "LOW" }));

    const openCases = statuses["OPEN"] || 0;
    const closedCases = statuses["CLOSED"] || 0;
    const clearanceRate = cases.length > 0 ? Math.round((closedCases / cases.length) * 100) : 0;

    return {
      success: true,
      data: {
        totalCases: cases.length,
        topCrimeTypes,
        hotspots,
        clearanceRate,
        openCases,
        closedCases,
        trends: [
          { indicator: "Most Common Crime", value: topCrimeTypes[0]?.type || "N/A" },
          { indicator: "Highest Risk Area", value: hotspots[0]?.location || "N/A" },
          { indicator: "Case Clearance Rate", value: `${clearanceRate}%` }
        ]
      }
    };
  } catch (error) {
    return { success: false, error: "Crime pattern analysis failed" };
  }
}

export async function getLocationIntel(location: string): Promise<ToolResult> {
  try {
    if (!location) {
      return { success: false, error: "Location is required" };
    }

    const cases = await storage.getCaseFiles(100);
    const logs = await storage.getFieldLogs(100);

    const locationCases = cases.filter(c => 
      c.location?.toLowerCase().includes(location.toLowerCase())
    );
    
    const locationLogs = logs.filter(l => 
      l.location?.toLowerCase().includes(location.toLowerCase())
    );

    const crimeBreakdown: Record<string, number> = {};
    for (const c of locationCases) {
      const crimeType = c.crimeType || "Unknown";
      crimeBreakdown[crimeType] = (crimeBreakdown[crimeType] || 0) + 1;
    }

    const HONOLULU_AREAS: Record<string, { riskLevel: string; notes: string; patrolAdvice: string }> = {
      waikiki: { riskLevel: "MEDIUM", notes: "Tourist area - high petty theft, pickpocketing", patrolAdvice: "Focus on crowded areas, watch for distraction tactics" },
      downtown: { riskLevel: "HIGH", notes: "Business district - property crime, assault after dark", patrolAdvice: "Increased patrols after business hours" },
      chinatown: { riskLevel: "HIGH", notes: "Historic area - drug activity, homeless camps", patrolAdvice: "Monitor known gathering spots" },
      "ala moana": { riskLevel: "MEDIUM", notes: "Shopping area - vehicle break-ins, theft", patrolAdvice: "Parking structure surveillance recommended" },
      kalihi: { riskLevel: "HIGH", notes: "Residential - property crime, domestic incidents", patrolAdvice: "Community engagement priority" },
      manoa: { riskLevel: "LOW", notes: "University area - minor incidents", patrolAdvice: "Standard patrol sufficient" },
      "pearl city": { riskLevel: "LOW", notes: "Suburban area - vehicle theft occasionally", patrolAdvice: "Routine patrols" },
      "north shore": { riskLevel: "LOW", notes: "Rural/Beach area - occasional vehicle break-ins", patrolAdvice: "Beach parking monitoring" }
    };

    const areaKey = Object.keys(HONOLULU_AREAS).find(k => location.toLowerCase().includes(k));
    const areaIntel = areaKey ? HONOLULU_AREAS[areaKey] : { 
      riskLevel: "UNKNOWN", 
      notes: "No specific intel available", 
      patrolAdvice: "Exercise standard caution" 
    };

    return {
      success: true,
      data: {
        location,
        ...areaIntel,
        recentIncidents: locationCases.length,
        recentObservations: locationLogs.length,
        crimeBreakdown: Object.entries(crimeBreakdown).map(([type, count]) => ({ type, count })),
        recentActivity: locationLogs.slice(0, 3).map(l => ({ 
          date: l.ts, 
          observation: l.text.slice(0, 100) 
        }))
      }
    };
  } catch (error) {
    return { success: false, error: "Failed to retrieve location intel" };
  }
}

export async function threatAssessment(situation: string): Promise<ToolResult> {
  try {
    if (!situation) {
      return { success: false, error: "Situation description is required" };
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        {
          role: "system",
          content: `You are a tactical AI providing threat assessments. Analyze situations and provide:
1. Threat Level (CRITICAL/HIGH/MEDIUM/LOW)
2. Immediate actions required
3. Resources needed
4. Potential complications
5. Recommended approach
Be concise and tactical. Think like Batman analyzing a situation.`
        },
        {
          role: "user",
          content: `Assess this situation: ${situation}`
        }
      ],
      max_tokens: 500
    });

    const analysis = response.choices[0]?.message?.content || "";
    
    let threatLevel = "MEDIUM";
    if (analysis.toLowerCase().includes("critical")) threatLevel = "CRITICAL";
    else if (analysis.toLowerCase().includes("high")) threatLevel = "HIGH";
    else if (analysis.toLowerCase().includes("low")) threatLevel = "LOW";

    return {
      success: true,
      data: {
        situation: situation.slice(0, 200),
        threatLevel,
        analysis,
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return { success: false, error: "Threat assessment failed" };
  }
}

export async function searchNews(topic: string = "honolulu crime"): Promise<ToolResult> {
  try {
    const query = topic || "honolulu crime news";
    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query + " news")}`;
    
    const response = await fetch(searchUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });

    if (!response.ok) {
      return { success: false, error: "News search failed" };
    }

    const html = await response.text();
    const results: { headline: string; snippet: string; source: string }[] = [];
    const resultRegex = /<a class="result__a"[^>]*>([^<]*)<\/a>[\s\S]*?<a class="result__snippet"[^>]*>([^<]*)</g;
    let match;
    
    while ((match = resultRegex.exec(html)) !== null && results.length < 8) {
      results.push({
        headline: match[1].trim(),
        snippet: match[2].trim(),
        source: "Web News"
      });
    }

    return {
      success: true,
      data: {
        topic,
        articles: results,
        retrievedAt: new Date().toISOString(),
        message: results.length > 0 ? `Found ${results.length} news articles` : "No recent news found"
      }
    };
  } catch (error) {
    return { success: false, error: "News monitoring failed" };
  }
}

export function getBatmanTrivia(category: string = "random"): ToolResult {
  const trivia = {
    villains: [
      { fact: "The Joker first appeared in Batman #1 in 1940, the same issue as Catwoman.", source: "DC Comics" },
      { fact: "The Riddler's real name is Edward Nigma (E. Nigma = Enigma).", source: "DC Comics" },
      { fact: "Mr. Freeze was originally a joke villain called 'Mr. Zero' before the 1960s TV show reinvented him.", source: "DC Comics" },
      { fact: "Bane broke Batman's back in the 'Knightfall' storyline (1993).", source: "DC Comics" },
      { fact: "The Court of Owls has controlled Gotham for centuries, predating even the Wayne family.", source: "New 52" }
    ],
    gadgets: [
      { fact: "The Batmobile has had over 15 different designs in comics, each tailored to specific missions.", source: "DC Comics" },
      { fact: "The Batarang was inspired by the Australian boomerang and first appeared in Detective Comics #31.", source: "DC Comics" },
      { fact: "Batman's cape is made of 'memory cloth' that becomes rigid when an electric current passes through it.", source: "Batman Begins" },
      { fact: "The Batcomputer can process 10 petabytes of data and is connected to every surveillance system in Gotham.", source: "DC Comics" }
    ],
    history: [
      { fact: "Kiano Okinaga-Yee witnessed his parents' murder at age 8 outside the Monarch Theatre.", source: "Batcomputer Records" },
      { fact: "Batman trained with the League of Assassins, mastering 127 martial arts.", source: "DC Comics" },
      { fact: "The Batcave was discovered when Kiano fell into it as a child.", source: "Batcomputer Records" },
      { fact: "Alfred Pennyworth served in the British SAS before becoming the Okinaga-Yee family butler.", source: "Batcomputer Records" }
    ],
    detective: [
      { fact: "Batman is considered the 'World's Greatest Detective' - a title he earned, not claimed.", source: "DC Comics" },
      { fact: "Batman can analyze a crime scene in under 30 seconds using his cowl's built-in forensics suite.", source: "DC Comics" },
      { fact: "The Batcomputer contains profiles on every known criminal in the Western hemisphere.", source: "DC Comics" },
      { fact: "Batman has a contingency plan to defeat every member of the Justice League, including himself.", source: "Tower of Babel" }
    ]
  };

  const categories = Object.keys(trivia);
  const selectedCategory = categories.includes(category) ? category : categories[Math.floor(Math.random() * categories.length)];
  const facts = trivia[selectedCategory as keyof typeof trivia];
  const randomFact = facts[Math.floor(Math.random() * facts.length)];

  return {
    success: true,
    data: {
      category: selectedCategory,
      ...randomFact
    }
  };
}

export async function solveRiddle(riddle: string): Promise<ToolResult> {
  try {
    if (!riddle) {
      return { success: false, error: "Riddle text is required" };
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        {
          role: "system",
          content: `You are Batman's AI solving riddles left by The Riddler. Analyze riddles methodically:
1. Identify wordplay, double meanings, and hidden clues
2. Consider Riddler's ego and theatrical nature
3. Look for references to Gotham locations, people, or events
4. Provide the answer with your reasoning
Be thorough but concise. Think like the World's Greatest Detective.`
        },
        {
          role: "user",
          content: `Solve this riddle: "${riddle}"`
        }
      ],
      max_tokens: 500
    });

    return {
      success: true,
      data: {
        riddle,
        solution: response.choices[0]?.message?.content || "Unable to solve",
        confidence: "HIGH",
        analyst: "BATCOMPUTER RIDDLE DECODER"
      }
    };
  } catch (error) {
    return { success: false, error: "Riddle analysis failed" };
  }
}

export function getGadgetStatus(): ToolResult {
  const gadgets = [
    { id: "grapple", name: "Grapple Gun", status: "READY", battery: 100, notes: "Fully charged" },
    { id: "batarang", name: "Batarangs", status: "READY", count: 12, notes: "Full complement" },
    { id: "smoke", name: "Smoke Pellets", status: "READY", count: 8, notes: "Standard load" },
    { id: "emp", name: "EMP Device", status: "READY", charges: 3, notes: "Charged" },
    { id: "tracker", name: "Bat-Trackers", status: "READY", count: 6, notes: "GPS enabled" },
    { id: "rebreather", name: "Rebreather", status: "READY", oxygen: "45 min", notes: "Full capacity" },
    { id: "lenses", name: "Contact Lenses", status: "ACTIVE", battery: 87, notes: "AR mode available" },
    { id: "comm", name: "Comm System", status: "ONLINE", range: "Global", notes: "Encrypted channel" }
  ];

  return {
    success: true,
    data: {
      gadgets,
      overallStatus: "ALL SYSTEMS OPERATIONAL",
      lastCheck: new Date().toISOString()
    }
  };
}

export function activateGadget(gadgetId: string, action: string = "deploy"): ToolResult {
  const validGadgets: Record<string, { name: string; actions: string[] }> = {
    grapple: { name: "Grapple Gun", actions: ["deploy", "retract", "test"] },
    batarang: { name: "Batarangs", actions: ["throw", "recall", "arm"] },
    smoke: { name: "Smoke Pellets", actions: ["deploy", "test"] },
    emp: { name: "EMP Device", actions: ["charge", "deploy", "test"] },
    tracker: { name: "Bat-Trackers", actions: ["deploy", "activate", "deactivate"] },
    comm: { name: "Comm System", actions: ["broadcast", "encrypt", "scramble"] }
  };

  if (!validGadgets[gadgetId]) {
    return { success: false, error: `Unknown gadget: ${gadgetId}` };
  }

  const gadget = validGadgets[gadgetId];
  
  return {
    success: true,
    data: {
      gadget: gadget.name,
      action,
      status: "EXECUTED",
      message: `${gadget.name} - ${action.toUpperCase()} command sent`,
      timestamp: new Date().toISOString()
    }
  };
}

export async function generateDailyBriefing(): Promise<ToolResult> {
  try {
    const [cases, logs, stats, cityWatch] = await Promise.all([
      storage.getCaseFiles(20),
      storage.getFieldLogs(20),
      storage.getSummaryStats(),
      getCityWatchStatus()
    ]);

    const openCases = cases.filter(c => c.status === "OPEN").length;
    const recentLogs = logs.slice(0, 5);
    const cityData = cityWatch.data as { riskLevel: string; temperature_c: number; conditions: string } | undefined;

    return {
      success: true,
      data: {
        date: new Date().toISOString().split("T")[0],
        cityStatus: {
          riskLevel: cityData?.riskLevel || "UNKNOWN",
          weather: `${cityData?.temperature_c || "N/A"}°C, ${cityData?.conditions || "Unknown"}`,
          activeCases: openCases,
          totalCases: cases.length
        },
        priorities: [
          openCases > 5 ? "HIGH CASELOAD - Prioritize case resolution" : "Case load manageable",
          cityData?.riskLevel === "ELEVATED" ? "ELEVATED RISK - Increase patrol frequency" : "Standard patrol schedule",
          "Review recent field observations for patterns"
        ],
        recentActivity: recentLogs.map(l => ({
          location: l.location,
          summary: l.text.slice(0, 80)
        })),
        recommendations: [
          "Check crime pattern analysis for emerging trends",
          "Review training performance and address weak areas",
          "Update case files with new intelligence"
        ]
      }
    };
  } catch (error) {
    return { success: false, error: "Failed to generate briefing" };
  }
}

export const TOOL_DEFINITIONS = [
  {
    type: "function" as const,
    function: {
      name: "get_field_logs",
      description: "Get recent field logs from the Batcomputer surveillance system. These are patrol notes and observations.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Number of logs to retrieve (max 50)", default: 10 }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "create_field_log",
      description: "Create a new field log entry in the Batcomputer. Use this to record surveillance observations, patrol notes, or incident reports.",
      parameters: {
        type: "object",
        properties: {
          location: { type: "string", description: "Location of the observation (e.g., 'Waikiki Beach', 'Downtown')" },
          text: { type: "string", description: "The observation or note content" }
        },
        required: ["location", "text"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_case_files",
      description: "Get case files from the Batcomputer crime database. These are tracked criminal cases.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Number of cases to retrieve (max 50)", default: 10 }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "create_case_file",
      description: "Create a new case file in the Batcomputer crime database. Use this to log new criminal cases or incidents.",
      parameters: {
        type: "object",
        properties: {
          caseId: { type: "string", description: "Unique case identifier (e.g., 'CASE-25-003')" },
          crimeType: { type: "string", description: "Type of crime (e.g., 'Theft', 'Assault', 'Vandalism')" },
          status: { type: "string", description: "Case status: 'OPEN', 'CLOSED', or 'PENDING'" },
          date: { type: "string", description: "Date of incident (YYYY-MM-DD format)" },
          location: { type: "string", description: "Location of the incident" },
          source: { type: "string", description: "Source of information (e.g., 'Witness', 'Radio Dispatch')" },
          notes: { type: "string", description: "Additional notes about the case" }
        },
        required: ["caseId", "crimeType", "status", "date", "location"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_summary_stats",
      description: "Get summary statistics from the Batcomputer including hot locations and top crime types.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_city_watch_status",
      description: "Get current city watch status including weather, time, and threat level for Honolulu.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_camera_status",
      description: "Get status of all surveillance cameras in the Batcomputer network.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "web_search",
      description: "Search the web for information. Use this to find current news, look up information, or research topics.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "The search query" }
        },
        required: ["query"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "image_search",
      description: "Search for images on the web. Use this when the user wants to see pictures, photos, or visual information about something. Returns image URLs that can be displayed.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "The image search query (e.g., 'suspect photo', 'Honolulu skyline', 'crime scene diagram')" },
          count: { type: "number", description: "Number of images to retrieve (1-10, default 4)" }
        },
        required: ["query"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "analyze_image",
      description: "Analyze an uploaded image using AI vision. Use this to analyze crime scenes, suspects, vehicles, or evidence photos.",
      parameters: {
        type: "object",
        properties: {
          imageUrl: { type: "string", description: "URL of the image to analyze" },
          analysisType: { type: "string", enum: ["general", "suspect", "scene", "vehicle", "evidence"], description: "Type of analysis to perform" }
        },
        required: ["imageUrl"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_training_recommendations",
      description: "Analyze training performance and provide personalized recommendations for improvement. Reviews all training module scores.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "analyze_crime_patterns",
      description: "Analyze all case files to identify crime patterns, hotspots, and trends in the data.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_location_intel",
      description: "Get detailed intelligence on a specific Honolulu location including crime history, risk level, and patrol advice.",
      parameters: {
        type: "object",
        properties: {
          location: { type: "string", description: "Location name (e.g., 'Waikiki', 'Downtown', 'Chinatown')" }
        },
        required: ["location"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "threat_assessment",
      description: "Analyze a situation and provide tactical threat assessment with recommended actions.",
      parameters: {
        type: "object",
        properties: {
          situation: { type: "string", description: "Description of the situation to assess" }
        },
        required: ["situation"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "search_news",
      description: "Search for recent news articles about crime, incidents, or topics relevant to Honolulu.",
      parameters: {
        type: "object",
        properties: {
          topic: { type: "string", description: "News topic to search for (default: Honolulu crime)" }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_batman_trivia",
      description: "Get Batman trivia facts. Use this when users ask about Batman lore, villains, gadgets, or history.",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string", enum: ["villains", "gadgets", "history", "detective", "random"], description: "Category of trivia" }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "solve_riddle",
      description: "Analyze and solve riddles using detective logic. Great for Riddler-style puzzles.",
      parameters: {
        type: "object",
        properties: {
          riddle: { type: "string", description: "The riddle text to solve" }
        },
        required: ["riddle"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_gadget_status",
      description: "Get status of all Batman gadgets including battery levels, ammo counts, and readiness.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "activate_gadget",
      description: "Activate or control a specific gadget. Send commands to grapple gun, batarangs, smoke pellets, EMP, trackers, contact lenses, or comm system.",
      parameters: {
        type: "object",
        properties: {
          gadgetId: { type: "string", enum: ["grapple", "batarang", "smoke", "emp", "tracker", "lenses", "comm"], description: "ID of the gadget" },
          action: { type: "string", description: "Action to perform (varies by gadget)" }
        },
        required: ["gadgetId"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "send_to_lenses",
      description: "Send data to the contact lens AR display. Can send text, coordinates, images, alerts, HUD updates, or target locks.",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["text", "coordinates", "image", "alert", "hud_update", "target_lock"], description: "Type of data to send" },
          content: { type: "string", description: "Content to display on the lenses" }
        },
        required: ["type", "content"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "generate_daily_briefing",
      description: "Generate a comprehensive daily briefing including city status, active cases, recent activity, and priorities.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_weather_alerts",
      description: "Get active NOAA weather alerts for Hawaii. Returns severe weather warnings, advisories, and watches.",
      parameters: { type: "object", properties: {} }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_earthquake_data",
      description: "Get recent USGS earthquake data for Hawaii region. Shows magnitude, location, and tsunami warnings.",
      parameters: {
        type: "object",
        properties: {
          minMagnitude: { type: "number", description: "Minimum magnitude to report (default 2.0)" }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_tide_info",
      description: "Get tide predictions for Hawaii harbors. Useful for maritime operations and beach patrol timing.",
      parameters: {
        type: "object",
        properties: {
          station: { type: "string", description: "NOAA station ID: 1612340 (Honolulu), 1615680 (Kahului/Maui), 1617760 (Hilo), 1611400 (Kauai)" }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "lookup_license_plate",
      description: "Search for public information about a license plate. Uses free public data sources.",
      parameters: {
        type: "object",
        properties: {
          plate: { type: "string", description: "License plate number" },
          state: { type: "string", description: "State abbreviation (default: HI)" }
        },
        required: ["plate"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "lookup_address",
      description: "Look up an address to get coordinates, map link, and location details.",
      parameters: {
        type: "object",
        properties: {
          address: { type: "string", description: "Street address to look up" }
        },
        required: ["address"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "search_person",
      description: "Search for publicly available information about a person. For investigative leads only.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Person's name to search" }
        },
        required: ["name"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "lookup_business",
      description: "Look up a business in Hawaii. Returns public information and registration details.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Business name to look up" }
        },
        required: ["name"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "calculate_distance",
      description: "Calculate the distance between two GPS coordinates. Returns distance in km, miles, and nautical miles.",
      parameters: {
        type: "object",
        properties: {
          lat1: { type: "number", description: "Latitude of first point" },
          lon1: { type: "number", description: "Longitude of first point" },
          lat2: { type: "number", description: "Latitude of second point" },
          lon2: { type: "number", description: "Longitude of second point" }
        },
        required: ["lat1", "lon1", "lat2", "lon2"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "to_phonetic_alphabet",
      description: "Convert text to NATO phonetic alphabet. Useful for clear radio communications.",
      parameters: {
        type: "object",
        properties: {
          text: { type: "string", description: "Text to convert (e.g., license plate, code)" }
        },
        required: ["text"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_radio_codes",
      description: "Get police radio/10-codes reference. Essential for monitoring police scanners.",
      parameters: {
        type: "object",
        properties: {
          codeType: { type: "string", enum: ["10-codes", "signal"], description: "Type of codes to retrieve" }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_hawaii_penal_code",
      description: "Look up Hawaii Revised Statutes (HRS) criminal codes. Get offense class and penalties.",
      parameters: {
        type: "object",
        properties: {
          offense: { type: "string", description: "Offense type to look up (e.g., 'assault', 'burglary', 'theft')" }
        },
        required: ["offense"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "translate_morse",
      description: "Translate text to/from Morse code. Useful for covert communications.",
      parameters: {
        type: "object",
        properties: {
          input: { type: "string", description: "Text or Morse code to translate" },
          direction: { type: "string", enum: ["to_morse", "from_morse"], description: "Translation direction" }
        },
        required: ["input"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "convert_time_zone",
      description: "Convert time between time zones. Hawaii (HST) to any other zone.",
      parameters: {
        type: "object",
        properties: {
          time: { type: "string", description: "Time to convert (HH:MM format)" },
          fromZone: { type: "string", description: "Source time zone (e.g., HST, PST, UTC)" },
          toZone: { type: "string", description: "Target time zone" }
        },
        required: ["time"]
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "generate_secure_code",
      description: "Generate a secure random code for operations, case IDs, or encryption keys.",
      parameters: {
        type: "object",
        properties: {
          length: { type: "number", description: "Code length (max 64)" },
          type: { type: "string", enum: ["numeric", "alpha", "alphanumeric", "hex", "full"], description: "Character set to use" }
        }
      }
    }
  },
  {
    type: "function" as const,
    function: {
      name: "get_honolulu_time",
      description: "Get the current time in Honolulu, Hawaii including date, time of day, and timezone info.",
      parameters: { type: "object", properties: {} }
    }
  }
];

export async function executeTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  switch (name) {
    case "get_field_logs":
      return getFieldLogs(args.limit as number | undefined);
    case "create_field_log":
      return createFieldLog(args.location as string, args.text as string);
    case "get_case_files":
      return getCaseFiles(args.limit as number | undefined);
    case "create_case_file":
      return createCaseFile(args as {
        caseId: string;
        crimeType: string;
        status: string;
        date: string;
        location: string;
        source?: string;
        notes?: string;
      });
    case "get_summary_stats":
      return getSummaryStats();
    case "get_city_watch_status":
      return getCityWatchStatus();
    case "get_camera_status":
      return getCameraStatus();
    case "web_search":
      return webSearch(args.query as string);
    case "image_search":
      return imageSearch(args.query as string, args.count as number | undefined);
    case "analyze_image":
      return analyzeImage(args.imageUrl as string, args.analysisType as string | undefined);
    case "get_training_recommendations":
      return getTrainingRecommendations();
    case "analyze_crime_patterns":
      return analyzeCrimePatterns();
    case "get_location_intel":
      return getLocationIntel(args.location as string);
    case "threat_assessment":
      return threatAssessment(args.situation as string);
    case "search_news":
      return searchNews(args.topic as string | undefined);
    case "get_batman_trivia":
      return getBatmanTrivia(args.category as string | undefined);
    case "solve_riddle":
      return solveRiddle(args.riddle as string);
    case "get_gadget_status":
      return getGadgetStatus();
    case "activate_gadget":
      return activateGadget(args.gadgetId as string, args.action as string | undefined);
    case "generate_daily_briefing":
      return generateDailyBriefing();
    case "get_weather_alerts":
      return getWeatherAlerts();
    case "get_earthquake_data":
      return getEarthquakeData(args.minMagnitude as number | undefined);
    case "get_tide_info":
      return getTideInfo(args.station as string | undefined);
    case "lookup_license_plate":
      return lookupLicensePlate(args.plate as string, args.state as string | undefined);
    case "lookup_address":
      return lookupAddress(args.address as string);
    case "search_person":
      return searchPerson(args.name as string);
    case "lookup_business":
      return lookupBusiness(args.name as string);
    case "calculate_distance":
      return calculateDistance(args.lat1 as number, args.lon1 as number, args.lat2 as number, args.lon2 as number);
    case "to_phonetic_alphabet":
      return toPhoneticAlphabet(args.text as string);
    case "get_radio_codes":
      return getRadioCodes(args.codeType as string | undefined);
    case "get_hawaii_penal_code":
      return getHawaiiPenalCode(args.offense as string);
    case "translate_morse":
      return translateMorse(args.input as string, args.direction as string | undefined);
    case "convert_time_zone":
      return convertTimeZone(args.time as string, args.fromZone as string | undefined, args.toZone as string | undefined);
    case "generate_secure_code":
      return generateSecureCode(args.length as number | undefined, args.type as string | undefined);
    case "get_honolulu_time":
      return getHonoluluTime();
    default:
      return { success: false, error: `Unknown tool: ${name}` };
  }
}
