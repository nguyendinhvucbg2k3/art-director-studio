export type DesignTrackId = 'brand' | 'social' | 'packaging' | 'illustration' | 'uiux';

export type AgentId = 'mina' | 'lumi' | 'bo' | 'piko' | 'taro' | 'kiri';

export type StageId = 'brief' | 'moodboard' | 'layout' | 'visual' | 'qa' | 'export';

export type StageStatus = 'locked' | 'working' | 'waiting_approval' | 'approved';

export type AgentPose = 'working' | 'walking' | 'talking' | 'presenting' | 'idle' | 'celebrating';

export type CameraPreset = 'overview' | 'review' | 'follow';

export interface AgentProfile {
  id: AgentId;
  name: string;
  role: string;
  shortRole: string;
  stageId: StageId;
  color: string;
  accentColor: string;
  deskPos: [number, number, number];
  deskLookAt: [number, number, number];
  reviewPos: [number, number, number];
  greeting: string;
  accessory: 'glasses' | 'beret' | 'beanie' | 'goggles' | 'monocle' | 'headphones';
}

export interface BriefData {
  projectName: string;
  clientGoal: string;
  targetAudience: string;
  toneMood: string;
  deliverables: string;
}

export interface MoodOption {
  id: string;
  title: string;
  desc: string;
  colors: string[];
}

export interface VisualPin {
  id: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  note: string;
}

export interface MoodReference {
  id: string;
  name: string;
  dataUrl: string;
}

export interface MoodboardData {
  selectedOptionId: string;
  palette: string[];
  fontPairing: string;
  directionNote: string;
  options: MoodOption[];
  references?: MoodReference[];
}

export interface LayoutData {
  headline: string;
  subheadline: string;
  cta: string;
  compositionStyle: string;
  aspectRatio: string;
}

export interface VisualVariant {
  id: string;
  label: string;
  engine: string;
  imageUrl: string;
  styleNote: string;
}

export interface VisualData {
  prompt: string;
  selectedVariantId: string;
  engine: 'Recraft Vector' | 'Ideogram 4.6 (Chữ đẹp)' | 'Flux / ComfyUI';
  variants: VisualVariant[];
  pins?: VisualPin[];
}

export interface QACheckItem {
  id: string;
  label: string;
  score: string;
  status: 'pass' | 'warn';
  note: string;
}

export interface QAData {
  overallScore: number;
  summary: string;
  checks: QACheckItem[];
}

export interface ExportProfile {
  id: string;
  name: string;
  tool: 'Figma' | 'Adobe' | 'Canva' | 'Standard';
  formats: string;
  note: string;
  selected: boolean;
}

export interface ExportData {
  profiles: ExportProfile[];
  handoffNote: string;
}

export interface TrackTemplate {
  id: DesignTrackId;
  label: string;
  shortLabel: string;
  description: string;
  brief: BriefData;
  moodboard: MoodboardData;
  layout: LayoutData;
  visual: VisualData;
  qa: QAData;
  exportData: ExportData;
}

export interface StageState {
  id: StageId;
  title: string;
  agentId: AgentId;
  status: StageStatus;
  revision: number;
  comments: { author: string; text: string; time: string }[];
}

export interface FeedEntry {
  id: string;
  agentId: AgentId | 'director';
  author: string;
  text: string;
  time: string;
  color: string;
}

export interface SavedProject {
  id: string;
  trackId: DesignTrackId;
  name: string;
  updatedAt: string;
  stages: StageState[];
  activeStageId: StageId;
  brief: BriefData;
  moodboard: MoodboardData;
  layout: LayoutData;
  visual: VisualData;
  exportData: ExportData;
  feed: FeedEntry[];
}
