/**
 * Handwritten mirror of `supabase/migrations`. Once the Supabase CLI is linked
 * this file can be replaced by `supabase gen types typescript --linked`.
 */

import type { Sport } from "@/lib/calculators/lactate";
import type {
  Reference as ActivityReference,
  Streams as ActivityStreams,
  Summary as ActivitySummary,
} from "@/lib/activities/analysis";
import type { TargetBasis, WorkoutBlock } from "@/lib/workouts/schema";
import type { MultisportSummary } from "@/lib/activities/multisport";
import type { BikeFitAnalysis } from "@/lib/bikefit/fit";
import type { Body, Findings, Intake, Screening } from "@/lib/bikefit/protocol";
import type { Bands, Discipline } from "@/lib/bikefit/templates";
import type {
  PlanLibraryFunctions,
  PlanLibraryTables,
} from "./plan-library.generated";

export type AccountRole = "coach" | "adept";

export type Profile = {
  id: string;
  role: AccountRole;
  full_name: string;
  email: string;
  accepted_terms_at: string | null;
  /**
   * Samtycke till behandling av hälsouppgifter (GDPR art. 9). Null betyder
   * inget samtycke, eller att det tagits tillbaka. Tidsstämplas av databasen.
   */
  health_consent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Coach = {
  id: string;
  company_name: string | null;
  /** Sätts i databasen, aldrig av coachen själv – se migrationen för medlemskap. */
  plan: "bas" | "medlem";
  /** Coachens egna referensgrupper. Null: appens utgångsvärden. */
  reference_levels?: unknown;
  /** Coachens egen träningsfilosofi till AI:n. Null: grundfilosofin gäller. */
  philosophy?: string | null;
  /** komplettera: grundfilosofin plus coachens. ersatt: bara coachens. */
  philosophy_mode?: "komplettera" | "ersatt";
  philosophy_updated_at?: string | null;
  /** Mötesrummet för videosamtal: en https-länk till Meet, Zoom, Teams … */
  meeting_url?: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * An adept is owned by a coach and exists whether or not the person has signed
 * up: `profile_id` stays null until an account is linked to the row.
 */
export type Adept = {
  id: string;
  coach_id: string | null;
  profile_id: string | null;
  full_name: string;
  email: string | null;
  sport: string | null;
  goal: string | null;
  current_level: string | null;
  last_active_at: string | null;
  /** När coachen senast skickade inbjudan till appen. Saknas före migrationen. */
  invited_at?: string | null;
  /** Sätts av admin, aldrig av coachen eller adepten själv. */
  plan: "bas" | "medlem";
  /** Referensgruppen adepten siktar mot, för gap-analysen. */
  target_level?: string | null;
  created_at: string;
  updated_at: string;
};

/** `coach_id === null` marks one of the built-in test types shared by everyone. */
export type TestType = {
  id: string;
  coach_id: string | null;
  label: string;
  default_unit: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type TestResult = {
  id: string;
  adept_id: string;
  test_type_id: string;
  value: number;
  unit: string;
  tested_on: string;
  comment: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Referensrad för VLamax-prediktionen: en atlet där VLamax faktiskt mätts.
 * `coach_id === null` markerar den inbyggda datan som alla coacher tränar på.
 */
export type VlamaxSample = {
  id: string;
  coach_id: string | null;
  label: string;
  sex: "man" | "kvinna";
  weight_kg: number;
  body_fat_pct: number;
  height_cm: number | null;
  age: number | null;
  sprint_seconds: number;
  watt_avg: number;
  /** Sparas men används inte av modellen längre. */
  watt_peak: number | null;
  vlamax: number;
  created_at: string;
  updated_at: string;
};

/** Ett testtillfälle: protokoll, gren och datum. Rådatan ligger i test_efforts. */
export type TestSessionRow = {
  id: string;
  adept_id: string;
  protocol: string;
  sport: string;
  intensity_unit: string;
  performed_on: string;
  weight_kg: number | null;
  /** Bara för det metabola protokollet – VLamax räknas per fettfri massa. */
  body_fat_pct: number | null;
  sex: "man" | "kvinna" | null;
  /** Slutet på ett stegtest: toppen på skalan och det som mättes där. */
  peak_intensity: number | null;
  vo2max: number | null;
  peak_lactate: number | null;
  peak_heart_rate: number | null;
  zone_scheme: string | null;
  training_phase: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Ett steg eller en ansträngning. Vilka fält som är satta beror på protokollet. */
export type TestEffortRow = {
  id: string;
  session_id: string;
  ordinal: number;
  intensity: number | null;
  duration_seconds: number | null;
  distance_m: number | null;
  lactate: number | null;
  heart_rate: number | null;
  /** Högsta puls i insatsen, när den kom ur en fil. */
  heart_rate_max: number | null;
  /** Insatsens egen dag, när den skiljer sig från testtillfällets. */
  performed_on: string | null;
  rpe: number | null;
  comment: string | null;
  created_at: string;
  updated_at: string;
};

/** Ett framräknat värde ur ett testtillfälle: CP, LT2, FTP, CS ... */
export type TestMetricRow = {
  id: string;
  session_id: string;
  key: string;
  value: number;
  unit: string;
  method: string | null;
  is_primary: boolean;
  created_at: string;
};

/**
 * Ett enskilt pass.
 *
 * `blocks` är jsonb: passet läses och skrivs som en helhet och frågas aldrig
 * ut steg för steg, till skillnad från test_efforts. Se migrationen.
 */
export type WorkoutRow = {
  id: string;
  adept_id: string;
  title: string;
  sport: Sport;
  summary: string | null;
  rationale: string | null;
  basis: TargetBasis;
  reference: number;
  critical: number | null;
  reserve: number | null;
  blocks: WorkoutBlock[];
  prompt: string | null;
  scheduled_for: string | null;
  /** Protokollet passet är en del av när det är ett test, annars null. */
  test_protocol: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Ett genomfört pass som hör till ett testtillfälle (många-till-många). */
export type TestActivityRow = {
  session_id: string;
  activity_id: string;
  created_by: string | null;
  created_at: string;
};

/** Adeptens bakgrund. Egen tabell så att adepts förblir coachens register. */
export type AdeptProfileRow = {
  adept_id: string;
  birth_year: number | null;
  sex: "man" | "kvinna" | "annat" | null;
  height_cm: number | null;
  training_years: number | null;
  weekly_hours: number | null;
  weekly_sessions: number | null;
  injuries: string | null;
  medical: string | null;
  strengths: string | null;
  weaknesses: string | null;
  goal: string | null;
  goal_date: string | null;
  /** Tävlingsfart i simning, sekunder per 100 m. */
  swim_im_pace: number | null;
  swim_703_pace: number | null;
  created_at: string;
  updated_at: string;
};

/** A: säsongens mål. B: viktigt men genomkört. C: träning med nummerlapp. */
export type RacePriority = "A" | "B" | "C";

export type RaceSport =
  | "cykling"
  | "löpning"
  | "simning"
  | "triathlon"
  | "annat";

/** En tävling i adeptens säsong. */
export type AdeptRaceRow = {
  id: string;
  adept_id: string;
  name: string;
  race_date: string;
  sport: RaceSport | null;
  distance: string | null;
  priority: RacePriority;
  target: string | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Ett styrkepass, planerat eller loggat. Övningarna ligger som jsonb, se migrationen. */
export type StrengthSessionRow = {
  id: string;
  adept_id: string;
  performed_on: string;
  /** planerad: lagt på en dag som mål; genomförd: loggat som gjort. */
  status: "planerad" | "genomförd";
  title: string | null;
  exercises: unknown;
  note: string | null;
  session_rpe: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** En bikefit: grenens band, vinklarna, cykelns mått och analysvideon. */
export type BikeFitRow = {
  id: string;
  adept_id: string;
  coach_id: string | null;
  performed_on: string;
  discipline: Discipline;
  bike: string | null;
  method: "video" | "manuell";
  angles: Partial<
    Record<"knee" | "trunk" | "elbow" | "shoulder" | "hip", number | null>
  >;
  bands: Bands;
  legs: {
    thighMm?: number | null;
    shankMm?: number | null;
    source?: "video" | "coach";
  };
  /** Cykelns mått efter fiten. */
  measures: Record<string, string | number | null>;
  /** Cykelns mått när adepten kom. */
  measures_before: Record<string, string | number | null>;
  body: Body;
  intake: Intake;
  screening: Screening;
  findings: Findings;
  /** Om vinklarna mättes före eller efter fitens ändringar. */
  angles_at: "före" | "efter";
  analysis: BikeFitAnalysis | null;
  video_path: string | null;
  frame_path: string | null;
  checklist: Record<string, boolean>;
  notes: string | null;
  changes: string | null;
  shared_at: string | null;
  created_at: string;
  updated_at: string;
};

/** AI-sammanfattningen av ett pass. Adepten ser den bara när den delats. */
export type ActivityAiSummaryRow = {
  activity_id: string;
  adept_id: string;
  headline: string;
  purpose: string | null;
  intensity: "lugnt" | "medel" | "högt" | null;
  body: string;
  model: string | null;
  edited: boolean;
  shared_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Coachens beslut om ett zonförslag ur träningen. */
export type ZoneReviewRow = {
  id: string;
  adept_id: string;
  sport: "cykling" | "löpning";
  decision: "godkänd" | "avvisad";
  /** CP i W, eller CS i m/s. */
  proposed_critical: number;
  /** W′ i J, eller D′ i m. */
  proposed_reserve: number | null;
  previous_critical: number | null;
  session_id: string | null;
  decided_by: string | null;
  created_at: string;
};

/** En period i säsongsplanen. Fasen är samma fem som testtillfällets. */
export type TrainingBlockRow = {
  id: string;
  adept_id: string;
  phase: "grund" | "uppbyggnad" | "specifik" | "topp" | "vila";
  /** Coachens eget namn på perioden; utan det visas fasens namn. */
  name: string | null;
  starts_on: string;
  ends_on: string;
  focus: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Ett genomfört pass eller lopp ur klockans fil, med sin analys. */
export type ActivityRow = {
  id: string;
  adept_id: string;
  race_id: string | null;
  /** En tävling – planerad (race_id satt) eller oplanerad. */
  is_race: boolean;
  name: string;
  sport: "cykling" | "löpning" | "simning" | "annat";
  started_at: string;
  performed_on: string;
  device: string | null;
  duration_s: number | null;
  moving_s: number | null;
  distance_m: number | null;
  ascent_m: number | null;
  summary: ActivitySummary;
  reference: ActivityReference | null;
  streams: ActivityStreams;
  laps: unknown[] | null;
  note: string | null;
  /** Coachens klassning efter huvudsyfte; null = automatisk. */
  intensity: "lugn" | "medel" | "hög" | null;
  /** En gren i ett multisportlopp: gemensamt id, grenens plats och delarna. */
  multisport: MultisportSummary | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Den dagliga incheckningen: sessions-RPE och Hoopers fyra frågor. */
export type AdeptCheckinRow = {
  id: string;
  adept_id: string;
  performed_on: string;
  session_rpe: number | null;
  duration_minutes: number | null;
  sleep: number | null;
  fatigue: number | null;
  soreness: number | null;
  stress: number | null;
  workout_id: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
};

/** Ett meddelande i tråden mellan coach och adept. */
export type CommunityChannel =
  | "allmant"
  | "lopning"
  | "cykling"
  | "simning"
  | "triathlon";

/** Ett delat pass eller testresultat, som en ögonblicksbild. */
export type CommunityAttachment = {
  kind: "workout" | "test";
  title: string;
  subtitle: string;
  lines: { label: string; value: string }[];
};

export type CommunityPostRow = {
  id: string;
  author_id: string;
  channel: CommunityChannel;
  body: string;
  attachment: CommunityAttachment | null;
  created_at: string;
  updated_at: string;
};

export type CommunityCommentRow = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

export type CommunityLikeRow = {
  post_id: string;
  profile_id: string;
  created_at: string;
};

export type CommunityFeedItem = {
  id: string;
  channel: CommunityChannel;
  body: string;
  attachment: CommunityAttachment | null;
  created_at: string;
  author_id: string;
  author_name: string;
  author_role: AccountRole;
  author_is_admin: boolean;
  likes: number;
  liked: boolean;
  comments: number;
};

export type CommunityComment = {
  id: string;
  body: string;
  created_at: string;
  author_id: string;
  author_name: string;
  author_role: AccountRole;
  author_is_admin: boolean;
};

export type AdminMember = {
  id: string;
  role: AccountRole;
  full_name: string;
  email: string;
  company_name: string | null;
  coach_name: string | null;
  plan: "bas" | "medlem";
  created_at: string;
  adept_count: number | null;
  is_admin: boolean;
};

export type CoachMessageRow = {
  id: string;
  adept_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  workout_id: string | null;
  session_id: string | null;
  /** Ett videosamtal meddelandet bär: tråden visar det som ett kort. */
  call_id?: string | null;
  created_at: string;
  /** Passet meddelandet gäller, när tråden hämtats med det. */
  workout?: { title: string; scheduled_for: string | null } | null;
};

/** Adeptens skattning av ett pass: passets RPE och den tyngsta repetitionens. */
export type WorkoutFeedbackRow = {
  workout_id: string;
  adept_id: string;
  session_rpe: number;
  hardest_rpe: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

/** Ett videosamtal mellan coach och adept, i coachens mötesrum. */
export type CoachCallRow = {
  id: string;
  adept_id: string;
  coach_id: string;
  starts_at: string;
  duration_minutes: number;
  topic: string | null;
  url: string;
  cancelled_at: string | null;
  created_at: string;
};

export type AiConversationRow = {
  id: string;
  adept_id: string;
  created_by: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type AiMessageRow = {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

/** Ett planförslag ur AI-chatten (ai-planning/draft.ts). */
export type AiPlanDraftRow = {
  id: string;
  conversation_id: string;
  message_id: string | null;
  adept_id: string;
  created_by: string;
  title: string;
  /** PlanDraft som det kom från modellen. */
  plan: unknown;
  warnings: string[];
  status: "förslag" | "inlagd" | "ersatt" | "förkastad";
  /** Det som skapades när förslaget lades in. */
  applied: {
    blocks: string[];
    workouts: string[];
    library: string[];
    replaced?: unknown[];
  } | null;
  created_at: string;
  applied_at: string | null;
};

export type LeadStatus = "ny" | "kontaktad" | "avslutad";

/** Contact request from the public site. */
export type Lead = {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  message: string;
  source: string | null;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
};

type Timestamps = "created_at" | "updated_at";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<
          Profile,
          Timestamps | "accepted_terms_at" | "health_consent_at"
        > &
          Partial<
            Pick<
              Profile,
              Timestamps | "accepted_terms_at" | "health_consent_at"
            >
          >;
        Update: Partial<Profile>;
        Relationships: [];
      };
      coaches: {
        Row: Coach;
        Insert: Pick<Coach, "id"> & Partial<Coach>;
        Update: Partial<Coach>;
        Relationships: [];
      };
      adepts: {
        Row: Adept;
        Insert: Pick<Adept, "full_name"> & Partial<Adept>;
        Update: Partial<Adept>;
        Relationships: [];
      };
      test_types: {
        Row: TestType;
        Insert: Pick<TestType, "label" | "default_unit"> & Partial<TestType>;
        Update: Partial<TestType>;
        Relationships: [];
      };
      leads: {
        Row: Lead;
        Insert: Pick<Lead, "first_name" | "email" | "message"> & Partial<Lead>;
        Update: Partial<Lead>;
        Relationships: [];
      };
      vlamax_samples: {
        Row: VlamaxSample;
        Insert: Omit<VlamaxSample, "id" | Timestamps> &
          Partial<Pick<VlamaxSample, "id">>;
        Update: Partial<VlamaxSample>;
        Relationships: [];
      };
      test_sessions: {
        Row: TestSessionRow;
        Insert: Pick<
          TestSessionRow,
          "adept_id" | "protocol" | "sport" | "intensity_unit"
        > &
          Partial<TestSessionRow>;
        Update: Partial<TestSessionRow>;
        Relationships: [];
      };
      test_efforts: {
        Row: TestEffortRow;
        Insert: Pick<TestEffortRow, "session_id" | "ordinal"> &
          Partial<TestEffortRow>;
        Update: Partial<TestEffortRow>;
        Relationships: [];
      };
      test_metrics: {
        Row: TestMetricRow;
        Insert: Pick<TestMetricRow, "session_id" | "key" | "value" | "unit"> &
          Partial<TestMetricRow>;
        Update: Partial<TestMetricRow>;
        Relationships: [];
      };
      ai_plan_drafts: {
        Row: AiPlanDraftRow;
        Insert: Pick<
          AiPlanDraftRow,
          "conversation_id" | "adept_id" | "title" | "plan"
        > &
          Partial<AiPlanDraftRow>;
        Update: Partial<AiPlanDraftRow>;
        Relationships: [];
      };
      test_activities: {
        Row: TestActivityRow;
        Insert: Pick<TestActivityRow, "session_id" | "activity_id"> &
          Partial<TestActivityRow>;
        Update: Partial<TestActivityRow>;
        Relationships: [];
      };
      workouts: {
        Row: WorkoutRow;
        Insert: Pick<
          WorkoutRow,
          "adept_id" | "title" | "sport" | "basis" | "reference" | "blocks"
        > &
          Partial<WorkoutRow>;
        Update: Partial<WorkoutRow>;
        Relationships: [];
      };
      adept_profiles: {
        Row: AdeptProfileRow;
        Insert: Pick<AdeptProfileRow, "adept_id"> & Partial<AdeptProfileRow>;
        Update: Partial<AdeptProfileRow>;
        Relationships: [];
      };
      adept_races: {
        Row: AdeptRaceRow;
        Insert: Pick<AdeptRaceRow, "adept_id" | "name" | "race_date"> &
          Partial<AdeptRaceRow>;
        Update: Partial<AdeptRaceRow>;
        Relationships: [];
      };
      strength_sessions: {
        Row: StrengthSessionRow;
        Insert: Pick<StrengthSessionRow, "adept_id" | "performed_on"> &
          Partial<StrengthSessionRow>;
        Update: Partial<StrengthSessionRow>;
        Relationships: [];
      };
      coach_calls: {
        Row: CoachCallRow;
        Insert: Pick<CoachCallRow, "adept_id" | "starts_at" | "url"> &
          Partial<CoachCallRow>;
        Update: Partial<CoachCallRow>;
        Relationships: [];
      };
      bike_fits: {
        Row: BikeFitRow;
        Insert: Pick<
          BikeFitRow,
          "adept_id" | "discipline" | "method" | "bands"
        > &
          Partial<BikeFitRow>;
        Update: Partial<BikeFitRow>;
        Relationships: [];
      };
      activity_summaries: {
        Row: ActivityAiSummaryRow;
        Insert: Pick<
          ActivityAiSummaryRow,
          "activity_id" | "adept_id" | "headline" | "body"
        > &
          Partial<ActivityAiSummaryRow>;
        Update: Partial<ActivityAiSummaryRow>;
        Relationships: [];
      };
      zone_reviews: {
        Row: ZoneReviewRow;
        Insert: Pick<
          ZoneReviewRow,
          "adept_id" | "sport" | "decision" | "proposed_critical"
        > &
          Partial<ZoneReviewRow>;
        Update: Partial<ZoneReviewRow>;
        Relationships: [];
      };
      training_blocks: {
        Row: TrainingBlockRow;
        Insert: Pick<
          TrainingBlockRow,
          "adept_id" | "phase" | "starts_on" | "ends_on"
        > &
          Partial<TrainingBlockRow>;
        Update: Partial<TrainingBlockRow>;
        Relationships: [];
      };
      activities: {
        Row: ActivityRow;
        Insert: Pick<
          ActivityRow,
          | "adept_id"
          | "name"
          | "sport"
          | "started_at"
          | "performed_on"
          | "streams"
        > &
          Partial<ActivityRow>;
        Update: Partial<ActivityRow>;
        Relationships: [];
      };
      adept_checkins: {
        Row: AdeptCheckinRow;
        Insert: Pick<AdeptCheckinRow, "adept_id"> & Partial<AdeptCheckinRow>;
        Update: Partial<AdeptCheckinRow>;
        Relationships: [];
      };
      community_posts: {
        Row: CommunityPostRow;
        Insert: Pick<CommunityPostRow, "author_id" | "body"> &
          Partial<CommunityPostRow>;
        Update: Partial<CommunityPostRow>;
        Relationships: [];
      };
      community_comments: {
        Row: CommunityCommentRow;
        Insert: Pick<CommunityCommentRow, "post_id" | "author_id" | "body"> &
          Partial<CommunityCommentRow>;
        Update: Partial<CommunityCommentRow>;
        Relationships: [];
      };
      community_likes: {
        Row: CommunityLikeRow;
        Insert: Pick<CommunityLikeRow, "post_id" | "profile_id"> &
          Partial<CommunityLikeRow>;
        Update: Partial<CommunityLikeRow>;
        Relationships: [];
      };
      coach_messages: {
        Row: CoachMessageRow;
        Insert: Pick<CoachMessageRow, "adept_id" | "sender_id" | "body"> &
          Partial<CoachMessageRow>;
        Update: Partial<CoachMessageRow>;
        Relationships: [];
      };
      workout_feedback: {
        Row: WorkoutFeedbackRow;
        Insert: Pick<
          WorkoutFeedbackRow,
          "workout_id" | "adept_id" | "session_rpe"
        > &
          Partial<WorkoutFeedbackRow>;
        Update: Partial<WorkoutFeedbackRow>;
        Relationships: [];
      };
      ai_conversations: {
        Row: AiConversationRow;
        Insert: Pick<AiConversationRow, "adept_id" | "created_by"> &
          Partial<AiConversationRow>;
        Update: Partial<AiConversationRow>;
        Relationships: [];
      };
      ai_messages: {
        Row: AiMessageRow;
        Insert: Pick<AiMessageRow, "conversation_id" | "role" | "content"> &
          Partial<AiMessageRow>;
        Update: Partial<AiMessageRow>;
        Relationships: [];
      };
      test_results: {
        Row: TestResult;
        Insert: Pick<
          TestResult,
          "adept_id" | "test_type_id" | "value" | "unit"
        > &
          Partial<TestResult>;
        Update: Partial<TestResult>;
        Relationships: [];
      };
    } & PlanLibraryTables;
    Views: { [_ in never]: never };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      admin_member_overview: {
        Args: Record<string, never>;
        Returns: AdminMember[];
      };
      admin_set_member_plan: {
        Args: { member: string; new_plan: "bas" | "medlem" };
        Returns: string;
      };
      my_coach_invitations: {
        Args: Record<string, never>;
        Returns: {
          id: string;
          coach_name: string;
          company_name: string | null;
          created_at: string;
        }[];
      };
      accept_coach_invitation: {
        Args: { invitation: string };
        Returns: string;
      };
      community_feed: {
        Args: {
          p_channel?: CommunityChannel | null;
          p_before?: string | null;
          p_limit?: number;
        };
        Returns: CommunityFeedItem[];
      };
      community_post_comments: {
        Args: { p_post: string };
        Returns: CommunityComment[];
      };
      mark_messages_read: {
        Args: { adept: string; workout?: string | null };
        Returns: number;
      };
      message_recipient: {
        Args: { adept: string };
        Returns: { email: string | null; full_name: string | null }[];
      };
    } & PlanLibraryFunctions;
    Enums: {
      account_role: AccountRole;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
