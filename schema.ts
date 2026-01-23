
import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ===== FIELD LOGS =====
export const fieldLogs = pgTable("field_logs", {
  id: serial("id").primaryKey(),
  ts: timestamp("ts").defaultNow().notNull(),
  location: text("location").default("Honolulu"),
  text: text("text").notNull(),
});

export const insertFieldLogSchema = createInsertSchema(fieldLogs).omit({ id: true, ts: true });
export type InsertFieldLog = z.infer<typeof insertFieldLogSchema>;
export type FieldLog = typeof fieldLogs.$inferSelect;

// ===== CASE FILES =====
export const caseFiles = pgTable("case_files", {
  id: serial("id").primaryKey(),
  caseId: text("case_id"), // e.g. "CASE-001"
  crimeType: text("crime_type"),
  status: text("status"),
  date: text("date"), // Incident date string
  location: text("location"),
  source: text("source"),
  notes: text("notes"),
  tsAdded: timestamp("ts_added").defaultNow().notNull(),
});

export const insertCaseFileSchema = createInsertSchema(caseFiles).omit({ id: true, tsAdded: true });
export type InsertCaseFile = z.infer<typeof insertCaseFileSchema>;
export type CaseFile = typeof caseFiles.$inferSelect;

// ===== CITY WATCH TYPES =====
export const cityWatchSchema = z.object({
  city: z.string(),
  time_utc: z.string(),
  temp_c: z.number().nullable(),
  wind_kmh: z.number().nullable(),
  conditions: z.string(),
  risk: z.enum(["NORMAL", "ELEVATED"]),
});
export type CityWatchData = z.infer<typeof cityWatchSchema>;

export const cameraSchema = z.object({
  name: z.string(),
  type: z.string(),
  url: z.string(),
});
export type Camera = z.infer<typeof cameraSchema>;

export const camerasResponseSchema = z.object({
  risk: z.enum(["NORMAL", "ELEVATED"]),
  cameras: z.array(cameraSchema),
});
export type CamerasResponse = z.infer<typeof camerasResponseSchema>;

export const summarySchema = z.object({
  hot_locations_7d: z.array(z.object({ location: z.string().nullable(), n: z.number() })),
  top_case_types_30d: z.array(z.object({ crime_type: z.string().nullable(), n: z.number() })),
});
export type SummaryData = z.infer<typeof summarySchema>;

// ===== LIVE CRIME INCIDENTS (from Honolulu Open Data) =====
export const liveCrimeSchema = z.object({
  id: z.string(),
  date: z.string(),
  offense: z.string(),
  location: z.string().nullable(),
  beat: z.string().nullable(),
});
export type LiveCrime = z.infer<typeof liveCrimeSchema>;

export const liveCrimesResponseSchema = z.object({
  incidents: z.array(liveCrimeSchema),
  lastUpdated: z.string(),
});
export type LiveCrimesResponse = z.infer<typeof liveCrimesResponseSchema>;

// ===== SUSPECTS =====
export const suspects = pgTable("suspects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  alias: text("alias"),
  status: text("status").default("ACTIVE"),
  threatLevel: text("threat_level").default("UNKNOWN"),
  lastSeen: text("last_seen"),
  notes: text("notes"),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSuspectSchema = createInsertSchema(suspects).omit({ id: true, createdAt: true });
export type InsertSuspect = z.infer<typeof insertSuspectSchema>;
export type Suspect = typeof suspects.$inferSelect;

// ===== VEHICLES =====
export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  plate: text("plate").notNull(),
  make: text("make"),
  model: text("model"),
  year: text("year"),
  color: text("color"),
  ownerName: text("owner_name"),
  ownerAddress: text("owner_address"),
  status: text("status").default("CLEAN"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertVehicleSchema = createInsertSchema(vehicles).omit({ id: true, createdAt: true });
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Vehicle = typeof vehicles.$inferSelect;

// ===== EVIDENCE =====
export const evidence = pgTable("evidence", {
  id: serial("id").primaryKey(),
  caseId: text("case_id"),
  type: text("type").notNull(),
  description: text("description"),
  location: text("location"),
  status: text("status").default("COLLECTED"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertEvidenceSchema = createInsertSchema(evidence).omit({ id: true, createdAt: true });
export type InsertEvidence = z.infer<typeof insertEvidenceSchema>;
export type Evidence = typeof evidence.$inferSelect;

// ===== SAFE HOUSES =====
export const safeHouses = pgTable("safe_houses", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  coordinates: text("coordinates"),
  status: text("status").default("SECURE"),
  supplies: text("supplies"),
  lastChecked: timestamp("last_checked"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSafeHouseSchema = createInsertSchema(safeHouses).omit({ id: true, createdAt: true });
export type InsertSafeHouse = z.infer<typeof insertSafeHouseSchema>;
export type SafeHouse = typeof safeHouses.$inferSelect;

// ===== INFORMANTS =====
export const informants = pgTable("informants", {
  id: serial("id").primaryKey(),
  codename: text("codename").notNull(),
  realName: text("real_name"),
  reliability: integer("reliability").default(50),
  specialty: text("specialty"),
  lastContact: timestamp("last_contact"),
  status: text("status").default("ACTIVE"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertInformantSchema = createInsertSchema(informants).omit({ id: true, createdAt: true });
export type InsertInformant = z.infer<typeof insertInformantSchema>;
export type Informant = typeof informants.$inferSelect;

// ===== ENCRYPTED COMMS =====
export const encryptedComms = pgTable("encrypted_comms", {
  id: serial("id").primaryKey(),
  sender: text("sender").notNull(),
  recipient: text("recipient").notNull(),
  content: text("content").notNull(),
  encrypted: text("encrypted").default("true"),
  expiresAt: timestamp("expires_at"),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertEncryptedCommSchema = createInsertSchema(encryptedComms).omit({ id: true, createdAt: true });
export type InsertEncryptedComm = z.infer<typeof insertEncryptedCommSchema>;
export type EncryptedComm = typeof encryptedComms.$inferSelect;

// ===== TRAINING RECORDS =====
export const trainingRecords = pgTable("training_records", {
  id: serial("id").primaryKey(),
  module: text("module").notNull(), // reaction, memory, observation, tactical
  score: integer("score").notNull(),
  difficulty: text("difficulty").default("STANDARD"),
  duration: integer("duration"), // seconds
  accuracy: integer("accuracy"), // percentage
  metadata: text("metadata"), // JSON string for extra data
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

export const insertTrainingRecordSchema = createInsertSchema(trainingRecords).omit({ id: true, completedAt: true });
export type InsertTrainingRecord = z.infer<typeof insertTrainingRecordSchema>;
export type TrainingRecord = typeof trainingRecords.$inferSelect;

// ===== VILLAIN CONVERSATIONS =====
export const villainConversations = pgTable("villain_conversations", {
  id: serial("id").primaryKey(),
  villainId: text("villain_id").notNull(),
  role: text("role").notNull(), // "villain" or "batman"
  content: text("content").notNull(),
  mood: text("mood"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertVillainConversationSchema = createInsertSchema(villainConversations).omit({ id: true, createdAt: true });
export type InsertVillainConversation = z.infer<typeof insertVillainConversationSchema>;
export type VillainConversation = typeof villainConversations.$inferSelect;

// ===== VILLAIN MEMORY SUMMARIES =====
export const villainMemories = pgTable("villain_memories", {
  id: serial("id").primaryKey(),
  villainId: text("villain_id").notNull().unique(),
  summary: text("summary").notNull(), // Condensed memory of key facts
  lastMood: text("last_mood").default("neutral"),
  totalConversations: integer("total_conversations").default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertVillainMemorySchema = createInsertSchema(villainMemories).omit({ id: true, updatedAt: true });
export type InsertVillainMemory = z.infer<typeof insertVillainMemorySchema>;
export type VillainMemory = typeof villainMemories.$inferSelect;

// ===== KIANO'S JOURNAL =====
export const journalEntries = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  title: text("title"),
  content: text("content").notNull(),
  mood: text("mood").default("focused"), // focused, angry, determined, reflective, vigilant
  category: text("category").default("personal"), // personal, case-notes, training, mission
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertJournalEntrySchema = createInsertSchema(journalEntries).omit({ id: true, createdAt: true });
export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;
export type JournalEntry = typeof journalEntries.$inferSelect;

// ===== WORKOUT LOGS =====
export const workoutLogs = pgTable("workout_logs", {
  id: serial("id").primaryKey(),
  workoutType: text("workout_type").notNull(), // strength, cardio, combat, flexibility
  exercises: text("exercises").notNull(), // JSON array of exercises completed
  duration: integer("duration"), // minutes
  intensity: text("intensity").default("moderate"), // light, moderate, intense, brutal
  notes: text("notes"),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

export const insertWorkoutLogSchema = createInsertSchema(workoutLogs).omit({ id: true, completedAt: true });
export type InsertWorkoutLog = z.infer<typeof insertWorkoutLogSchema>;
export type WorkoutLog = typeof workoutLogs.$inferSelect;

// ===== DAILY PROTOCOLS =====
export const dailyProtocols = pgTable("daily_protocols", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(), // YYYY-MM-DD
  wakeTime: text("wake_time"),
  sleepTime: text("sleep_time"),
  patrolStart: text("patrol_start"),
  patrolEnd: text("patrol_end"),
  tasks: text("tasks"), // JSON array of planned tasks
  completed: text("completed"), // JSON array of completed task IDs
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDailyProtocolSchema = createInsertSchema(dailyProtocols).omit({ id: true, createdAt: true });
export type InsertDailyProtocol = z.infer<typeof insertDailyProtocolSchema>;
export type DailyProtocol = typeof dailyProtocols.$inferSelect;
