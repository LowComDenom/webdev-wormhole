import type { BackendPath, DatabasePath, FrontendPath } from "@/context/StackContext";

export type RelayFeatureId =
  | "accounts"
  | "profiles"
  | "direct-messages"
  | "user-stats"
  | "group-chats"
  | "media-upload"
  | "group-search";

export interface RelayFeatureMeta {
  id: RelayFeatureId;
  label: string;
  shortLabel: string;
  description: string;
  accent: string;
}

export const RELAY_FEATURES: RelayFeatureMeta[] = [
  {
    id: "accounts",
    label: "User Accounts & Auth",
    shortLabel: "Accounts",
    description: "Secure sessions, OAuth 2.0 PKCE sign-in, and passwordless WebAuthn passkeys.",
    accent: "indigo",
  },
  {
    id: "profiles",
    label: "User Profiles",
    shortLabel: "Profiles",
    description: "Editable display names, handles, bios, online status, and avatar uploads.",
    accent: "cyan",
  },
  {
    id: "direct-messages",
    label: "Direct Messaging (1-on-1)",
    shortLabel: "DMs",
    description: "Private encrypted-in-transit threads with keyset pagination and live updates.",
    accent: "emerald",
  },
  {
    id: "user-stats",
    label: "User Statistics & Data",
    shortLabel: "Stats",
    description: "SQL CTEs & window functions powering activity charts and response-time metrics.",
    accent: "amber",
  },
  {
    id: "group-chats",
    label: "Message Groups (3+ People)",
    shortLabel: "Groups",
    description: "Many-to-many junction tables, member roles, fan-out delivery, and typing indicators.",
    accent: "indigo",
  },
  {
    id: "media-upload",
    label: "Image & Audio Upload / Playback",
    shortLabel: "Media",
    description: "Magic-byte validation, R2 storage, Range 206 streaming, and Web Audio waveforms.",
    accent: "rose",
  },
  {
    id: "group-search",
    label: "Group-Wide Content Search",
    shortLabel: "Search",
    description: "BM25, TF-IDF, fuzzy matching, and attachment OCR/transcript weighted ranking.",
    accent: "cyan",
  },
];

export type LabId =
  | "ts-event-loop"
  | "sql-workbench"
  | "middleware-pipeline"
  | "auth-ceremony"
  | "framework-comparator"
  | "media-waveform"
  | "animation-studio"
  | "search-algorithm"
  | "deploy-config";

export type DiagramId =
  | "fullstack-overview"
  | "er-schema"
  | "oauth-pkce"
  | "passkey-flow"
  | "edge-topology"
  | "search-pipeline";

export type StackDimension = "frontend" | "backend" | "database";

export interface CodeVariant {
  label: string;
  language: string;
  filename: string;
  code: string;
  note?: string;
}

export type LessonSection =
  | {
      type: "prose";
      id: string;
      heading: string;
      paragraphs: string[];
      bullets?: string[];
    }
  | {
      type: "callout";
      variant: "beginner-ts" | "beginner-node" | "info" | "warning" | "tip";
      title: string;
      body: string;
      collapsible?: boolean;
      codeExample?: { language: string; filename?: string; code: string };
    }
  | {
      type: "code";
      title: string;
      filename: string;
      language: string;
      code: string;
      caption?: string;
    }
  | {
      type: "adaptiveCode";
      title: string;
      description?: string;
      dimension: "frontend";
      variants: Record<FrontendPath, CodeVariant>;
    }
  | {
      type: "adaptiveCode";
      title: string;
      description?: string;
      dimension: "backend";
      variants: Record<BackendPath, CodeVariant>;
    }
  | {
      type: "adaptiveCode";
      title: string;
      description?: string;
      dimension: "database";
      variants: Record<DatabasePath, CodeVariant>;
    }
  | {
      type: "comparisonTable";
      title: string;
      headers: string[];
      rows: string[][];
    }
  | {
      type: "diagram";
      diagramId: DiagramId;
      title: string;
      caption: string;
    }
  | {
      type: "steps";
      title: string;
      items: Array<{ title: string; detail: string; command?: string }>;
    };

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonFileTouch {
  /** Logical path inside the user's `relay/` project (stack tokens like `{uiExt}` resolve dynamically) */
  path: string;
  /** Short explanation of what this file does in Relay */
  note: string;
}

export interface LessonWalkthrough {
  /** Brief recap of what was just built in the previous lesson */
  previousRecap?: string;
  /** Exact piece of Relay being constructed in this lesson */
  buildGoal: string;
  /** What works in Relay by the time this lesson finishes */
  milestoneAfter: string;
  /** New files introduced in this lesson */
  createdFiles: LessonFileTouch[];
  /** Existing files edited or wired up in this lesson */
  modifiedFiles?: LessonFileTouch[];
}

export interface Lesson {
  id: string;
  slug: string;
  moduleId: string;
  number: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  relayFeatures: RelayFeatureId[];
  stackDimensions: StackDimension[];
  walkthrough: LessonWalkthrough;
  sections: LessonSection[];
  embeddedLab?: LabId;
  quiz: QuizQuestion[];
}

export interface CurriculumModule {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  description: string;
  accent: string;
  icon: string;
  lessons: Lesson[];
}
