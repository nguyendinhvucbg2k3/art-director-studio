import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Eye,
  FolderOpen,
  Gamepad2,
  HardDrive,
  Layers,
  MessageCircle,
  Palette,
  RotateCcw,
  Settings2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AGENTS,
  DEPARTMENTS,
  getDepartmentAgents,
  getDepartmentTracks,
  getStageTitle,
  STAGE_ORDER,
  TRACK_TEMPLATES,
} from './data/workflowData';
import type {
  AgentId,
  AgentPose,
  BriefData,
  CameraPreset,
  DepartmentId,
  DesignTrackId,
  ExportData,
  FeedEntry,
  LayoutData,
  MoodboardData,
  SavedProject,
  StageId,
  StageState,
  VisualData,
} from './types/studio';
import { StudioScene } from './components/StudioScene';
import { ReviewDrawer } from './components/ReviewDrawer';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { ProjectsModal } from './components/ProjectsModal';
import { LocalFolderModal } from './components/LocalFolderModal';
import {
  parseFallbackFileList,
  pickLocalFolder,
  rescanAttachedFolder,
  writeTextFileToFolder,
  type AttachedFolderSession,
  type LocalFolderFile,
} from './utils/localFolderService';

interface AgentRuntime {
  pos: [number, number, number];
  lookAt: [number, number, number];
  pose: AgentPose;
  speech?: string;
}

function nowTime() {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function buildInitialStages(dept: DepartmentId): StageState[] {
  const deptAgents = getDepartmentAgents(dept);
  return STAGE_ORDER.map((id, idx) => {
    const agent = deptAgents.find((a) => a.stageId === id) ?? deptAgents[0];
    return {
      id,
      title: getStageTitle(dept, id),
      agentId: agent.id,
      status: idx === 0 ? 'waiting_approval' : 'locked',
      revision: 1,
      comments: [],
      messages: [
        {
          id: `q-${id}-${agent.id}`,
          sender: 'agent',
          author: agent.name,
          text: agent.initialQuestion,
          time: nowTime(),
          kind: 'question',
        },
      ],
    };
  });
}

function buildAgentTargetsForStages(
  dept: DepartmentId,
  stageList: StageState[]
): Partial<Record<AgentId, AgentRuntime>> {
  const map: Partial<Record<AgentId, AgentRuntime>> = {};
  const deptAgents = getDepartmentAgents(dept);
  for (const agent of deptAgents) {
    const st = stageList.find((s) => s.id === agent.stageId);
    if (st?.status === 'waiting_approval') {
      map[agent.id] = {
        pos: agent.reviewPos,
        lookAt: [0, 0, 0.25],
        pose: 'presenting',
        speech: agent.greeting,
      };
    } else {
      map[agent.id] = {
        pos: agent.deskPos,
        lookAt: agent.deskLookAt,
        pose: 'idle',
      };
    }
  }
  return map;
}

const AMBIENT_LINES: Record<DepartmentId, { from: AgentId; to: AgentId; msg: string }[]> = {
  design: [
    { from: 'lumi', to: 'bo', msg: 'Mình thấy tông đất nung phối giấy kem dịu mắt cực!' },
    { from: 'piko', to: 'taro', msg: 'Lát nữa bạn nhớ soi giúp tớ ánh sáng viền nhé!' },
    { from: 'kiri', to: 'lumi', msg: 'File xuất đợt này có bản Canva Free cho khách luôn nha.' },
    { from: 'bo', to: 'mina', msg: 'Brief rõ ràng thì lên bố cục nhanh hẳn luôn đó Mina!' },
  ],
  esports: [
    { from: 'v_art', to: 'v_obs', msg: 'Giữ sạch particle nhiễu để khung OBS 16:9 sắc nét nhé V-OBS!' },
    { from: 'v_obs', to: 'v_qa', msg: 'Lát nữa check giúp tớ Safe-Zone Minimap bản Phone Mirror nha!' },
    { from: 'v_auto', to: 'v_producer', msg: 'Script .jsx giữ nguyên Layer Styles & dấu tiếng Việt đã sẵn sàng!' },
    { from: 'v_motion', to: 'v_art', msg: 'Teaser Coming Soon khớp nhịp nhạc 128 BPM với Key Visual rồi!' },
  ],
};

const STORAGE_KEY = 'art-director-studio-projects-v2';

function createProjectFromTrack(trackId: DesignTrackId, customName?: string): SavedProject {
  const tpl = TRACK_TEMPLATES[trackId];
  const dept = tpl.departmentId;
  const name = customName?.trim() || tpl.brief.projectName;
  const firstAgent = getDepartmentAgents(dept).find((a) => a.stageId === 'brief')!;
  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    departmentId: dept,
    trackId,
    name,
    updatedAt: nowTime(),
    stages: buildInitialStages(dept),
    activeStageId: 'brief',
    brief: { ...tpl.brief, projectName: name },
    moodboard: { ...tpl.moodboard, references: [] },
    layout: { ...tpl.layout },
    visual: { ...tpl.visual, pins: [] },
    exportData: { ...tpl.exportData },
    feed: [
      {
        id: `init-${Date.now()}`,
        agentId: firstAgent.id,
        author: firstAgent.name,
        text: `Chào Giám đốc! Em đã mở "${name}" ở ${DEPARTMENTS[dept].shortName}, mời sếp trả lời câu hỏi & duyệt bước 1 ạ.`,
        time: nowTime(),
        color: firstAgent.color,
      },
    ],
  };
}

function hydrateLegacyProject(p: SavedProject): SavedProject {
  const tpl = TRACK_TEMPLATES[p.trackId] ?? TRACK_TEMPLATES.brand;
  const dept: DepartmentId = p.departmentId ?? tpl.departmentId ?? 'design';
  const deptAgents = getDepartmentAgents(dept);
  const stages = (p.stages ?? buildInitialStages(dept)).map((s) => {
    const agent = AGENTS[s.agentId] ?? deptAgents.find((a) => a.stageId === s.id) ?? deptAgents[0];
    return {
      ...s,
      agentId: agent.id,
      title: s.title || getStageTitle(dept, s.id),
      messages:
        Array.isArray(s.messages) && s.messages.length > 0
          ? s.messages
          : [
              {
                id: `q-${s.id}-${agent.id}`,
                sender: 'agent' as const,
                author: agent.name,
                text: agent.initialQuestion,
                time: nowTime(),
                kind: 'question' as const,
              },
            ],
    };
  });
  return { ...p, departmentId: dept, stages };
}

function readUrlLaunchParams(): {
  dept?: DepartmentId;
  track?: DesignTrackId;
  project?: string;
  stage?: StageId;
} {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const rawDept = params.get('dept');
  const rawTrack = params.get('track');
  const rawProject = params.get('project');
  const rawStage = params.get('stage');

  const dept: DepartmentId | undefined =
    rawDept === 'esports' || rawDept === 'design' ? rawDept : undefined;
  const track: DesignTrackId | undefined =
    rawTrack && rawTrack in TRACK_TEMPLATES ? (rawTrack as DesignTrackId) : undefined;
  const stage: StageId | undefined =
    rawStage && STAGE_ORDER.includes(rawStage as StageId) ? (rawStage as StageId) : undefined;

  return { dept, track, project: rawProject ?? undefined, stage };
}

function loadInitialProjects(): { projects: SavedProject[]; initialId: string } {
  const launch = readUrlLaunchParams();
  let list: SavedProject[] = [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedProject[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        list = parsed.map(hydrateLegacyProject);
      }
    }
  } catch {
    // ignore storage errors
  }

  if (list.length === 0) {
    list = [createProjectFromTrack('brand'), createProjectFromTrack('esports_aov')];
  }

  // Handle Skill Deep-Link auto-launch (?dept=esports&track=...&project=...)
  if (launch.dept || launch.track || launch.project) {
    const targetTrack: DesignTrackId =
      launch.track ?? (launch.dept ? DEPARTMENTS[launch.dept].defaultTrack : 'brand');
    const targetDept = TRACK_TEMPLATES[targetTrack].departmentId;

    if (launch.project) {
      const existing = list.find(
        (p) => p.name.toLowerCase() === launch.project!.toLowerCase() && p.departmentId === targetDept
      );
      if (existing) {
        if (launch.stage) existing.activeStageId = launch.stage;
        return { projects: list, initialId: existing.id };
      }
      const created = createProjectFromTrack(targetTrack, launch.project);
      if (launch.stage) created.activeStageId = launch.stage;
      return { projects: [created, ...list], initialId: created.id };
    }

    const matchingDeptProj = list.find((p) => p.departmentId === targetDept);
    if (matchingDeptProj) {
      if (launch.stage) matchingDeptProj.activeStageId = launch.stage;
      return { projects: list, initialId: matchingDeptProj.id };
    }
    const created = createProjectFromTrack(targetTrack);
    return { projects: [created, ...list], initialId: created.id };
  }

  return { projects: list, initialId: list[0].id };
}

export function App() {
  const boot = useMemo(() => loadInitialProjects(), []);
  const [projects, setProjects] = useState<SavedProject[]>(boot.projects);
  const [currentProjectId, setCurrentProjectId] = useState<string>(boot.initialId);
  const initialProject =
    boot.projects.find((p) => p.id === boot.initialId) ?? boot.projects[0];

  const [departmentId, setDepartmentId] = useState<DepartmentId>(initialProject.departmentId);
  const [trackId, setTrackId] = useState<DesignTrackId>(initialProject.trackId);
  const template = TRACK_TEMPLATES[trackId];
  const deptAgents = useMemo(() => getDepartmentAgents(departmentId), [departmentId]);
  const deptTracks = useMemo(() => getDepartmentTracks(departmentId), [departmentId]);

  const [stages, setStages] = useState<StageState[]>(initialProject.stages);
  const [activeStageId, setActiveStageId] = useState<StageId>(initialProject.activeStageId);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(
    initialProject.stages.find((s) => s.id === initialProject.activeStageId)?.agentId ??
      deptAgents[0].id
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [showSettings, setShowSettings] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [showLocalFolder, setShowLocalFolder] = useState(false);
  const [folderSession, setFolderSession] = useState<AttachedFolderSession | null>(null);
  const [folderLastSavedAt, setFolderLastSavedAt] = useState<string | null>(null);
  const [isFolderSyncing, setIsFolderSyncing] = useState(false);

  // Editable deliverables per stage
  const [brief, setBrief] = useState<BriefData>(initialProject.brief);
  const [moodboard, setMoodboard] = useState<MoodboardData>(initialProject.moodboard);
  const [layout, setLayout] = useState<LayoutData>(initialProject.layout);
  const [visual, setVisual] = useState<VisualData>(initialProject.visual);
  const [exportData, setExportData] = useState<ExportData>(initialProject.exportData);

  // Live 3D agent coordinates, poses & Vietnamese speech bubbles
  const [agentTargets, setAgentTargets] = useState<Partial<Record<AgentId, AgentRuntime>>>(() =>
    buildAgentTargetsForStages(initialProject.departmentId, initialProject.stages)
  );

  // Live activity feed
  const [feed, setFeed] = useState<FeedEntry[]>(initialProject.feed);

  const timersRef = useRef<number[]>([]);
  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const pushFeed = useCallback(
    (agentId: AgentId | 'director', author: string, text: string, color: string) => {
      setFeed((prev) => [
        { id: `${Date.now()}-${Math.random()}`, agentId, author, text, time: nowTime(), color },
        ...prev.slice(0, 18),
      ]);
    },
    []
  );

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Subtle ambient life so idle agents feel natural in the active department
  useEffect(() => {
    let idx = 0;
    const lines = AMBIENT_LINES[departmentId];
    const interval = window.setInterval(() => {
      const sample = lines[idx % lines.length];
      idx += 1;
      setAgentTargets((prev) => {
        const fromState = prev[sample.from];
        const toState = prev[sample.to];
        if (!fromState || !toState || fromState.pose !== 'idle') return prev;
        return {
          ...prev,
          [sample.from]: {
            ...fromState,
            lookAt: toState.pos,
            speech: sample.msg,
          },
        };
      });
      schedule(() => {
        setAgentTargets((prev) => {
          const fromState = prev[sample.from];
          if (!fromState || fromState.pose !== 'idle') return prev;
          return {
            ...prev,
            [sample.from]: {
              ...fromState,
              lookAt: AGENTS[sample.from].deskLookAt,
              speech: undefined,
            },
          };
        });
      }, 3600);
    }, 10500);
    return () => window.clearInterval(interval);
  }, [departmentId, schedule]);

  const applyProjectSnapshot = useCallback(
    (proj: SavedProject) => {
      clearAllTimers();
      const hydrated = hydrateLegacyProject(proj);
      setCurrentProjectId(hydrated.id);
      setDepartmentId(hydrated.departmentId);
      setTrackId(hydrated.trackId);
      setStages(hydrated.stages);
      setActiveStageId(hydrated.activeStageId);
      setBrief(hydrated.brief);
      setMoodboard(hydrated.moodboard);
      setLayout(hydrated.layout);
      setVisual(hydrated.visual);
      setExportData(hydrated.exportData);
      setFeed(hydrated.feed);
      const activeSt = hydrated.stages.find((s) => s.id === hydrated.activeStageId) ?? hydrated.stages[0];
      setSelectedAgentId(activeSt.agentId);
      setAgentTargets(buildAgentTargetsForStages(hydrated.departmentId, hydrated.stages));
      setDrawerOpen(true);
    },
    [clearAllTimers]
  );

  const resetStudioForTrack = useCallback(
    (nextTrackId: DesignTrackId) => {
      clearAllTimers();
      const nextTemplate = TRACK_TEMPLATES[nextTrackId];
      const nextDept = nextTemplate.departmentId;
      const nextStages = buildInitialStages(nextDept);
      const firstAgent = getDepartmentAgents(nextDept).find((a) => a.stageId === 'brief')!;

      setDepartmentId(nextDept);
      setTrackId(nextTrackId);
      setBrief({ ...nextTemplate.brief });
      setMoodboard({ ...nextTemplate.moodboard, references: [] });
      setLayout({ ...nextTemplate.layout });
      setVisual({ ...nextTemplate.visual, pins: [] });
      setExportData({ ...nextTemplate.exportData });
      setStages(nextStages);
      setActiveStageId('brief');
      setSelectedAgentId(firstAgent.id);
      setDrawerOpen(true);
      setAgentTargets(buildAgentTargetsForStages(nextDept, nextStages));
      setFeed([
        {
          id: `${Date.now()}-reset`,
          agentId: firstAgent.id,
          author: firstAgent.name,
          text: `Đã khởi tạo "${nextTemplate.brief.projectName}" (${DEPARTMENTS[nextDept].shortName}). Mời sếp trao đổi & duyệt bước 1 nhé!`,
          time: nowTime(),
          color: firstAgent.color,
        },
      ]);
    },
    [clearAllTimers]
  );

  const handleSwitchDepartment = useCallback(
    (nextDept: DepartmentId) => {
      if (nextDept === departmentId) return;
      const existing = projects.find((p) => p.departmentId === nextDept);
      if (existing) {
        applyProjectSnapshot(existing);
      } else {
        const created = createProjectFromTrack(DEPARTMENTS[nextDept].defaultTrack);
        setProjects((prev) => [created, ...prev]);
        applyProjectSnapshot(created);
      }
    },
    [applyProjectSnapshot, departmentId, projects]
  );

  const handleSelectAgent = useCallback((agentId: AgentId) => {
    const agent = AGENTS[agentId];
    setSelectedAgentId(agentId);
    setActiveStageId(agent.stageId);
    setDrawerOpen(true);
  }, []);

  // Interactive Direct Q&A inside the 3D Studio
  const handleSendMessage = useCallback(
    (stageId: StageId, text: string) => {
      const stage = stages.find((s) => s.id === stageId);
      if (!stage) return;
      const agent = AGENTS[stage.agentId];
      const ts = nowTime();

      setStages((prev) =>
        prev.map((s) =>
          s.id === stageId
            ? {
                ...s,
                messages: [
                  ...(s.messages ?? []),
                  {
                    id: `dir-${Date.now()}`,
                    sender: 'director',
                    author: 'Bạn (Giám đốc)',
                    text,
                    time: ts,
                    kind: 'answer',
                  },
                ],
              }
            : s
        )
      );

      pushFeed('director', 'Bạn (Art Director)', `Trả lời ${agent.name}: "${text}"`, '#2b241d');

      // Make the 3D agent animate talking and face the review table immediately
      setAgentTargets((prev) => ({
        ...prev,
        [agent.id]: {
          pos: prev[agent.id]?.pos ?? agent.reviewPos,
          lookAt: [0, 0, 0.25],
          pose: 'talking',
          speech: `Đã nhận ý sếp: "${text.slice(0, 44)}${text.length > 44 ? '…' : ''}"`,
        },
      }));

      // Contextual reply & live record into deliverables
      schedule(() => {
        const replyText =
          stageId === 'brief'
            ? `Em đã ghi nhận định hướng "${text}" vào Brief! Sếp kiểm tra lại các ô bên dưới rồi bấm Duyệt & Tiếp tục hoặc nhắn thêm cho em nhé.`
            : stageId === 'moodboard'
              ? `Rõ rồi sếp! Mình đã lưu ghi chú thẩm mỹ "${text}" vào hướng Moodboard. Sếp xem bảng màu & tương phản bên dưới ổn chưa nhé!`
              : stageId === 'layout'
                ? `Em đã cập nhật lưu ý bố cục "${text}" cho khung thiết kế. Sếp duyệt khi thấy cân đối nhé!`
                : stageId === 'visual'
                  ? `Em đã ghi nhận chỉ đạo "${text}" (kèm các ghim tọa độ nếu có) vào hồ sơ Visual để Antigravity sinh/chỉnh đúng ý sếp!`
                  : stageId === 'qa'
                    ? `Tớ đã ghi chú yêu cầu kiểm định "${text}" vào biên bản QA. Sếp quyết định duyệt sang bước cuối hay quay lại sửa nhé!`
                    : `Em đã lưu yêu cầu đóng gói "${text}". Sếp có thể bấm "Lưu về thư mục" hoặc "Chép Prompt chạy Antigravity" ngay bên dưới!`;

        setStages((prev) =>
          prev.map((s) =>
            s.id === stageId
              ? {
                  ...s,
                  messages: [
                    ...(s.messages ?? []),
                    {
                      id: `ag-${Date.now()}`,
                      sender: 'agent',
                      author: agent.name,
                      text: replyText,
                      time: nowTime(),
                      kind: 'reply',
                    },
                  ],
                }
              : s
          )
        );

        setAgentTargets((prev) => ({
          ...prev,
          [agent.id]: {
            pos: prev[agent.id]?.pos ?? agent.reviewPos,
            lookAt: [0, 0, 0.25],
            pose: stage.status === 'waiting_approval' ? 'presenting' : 'idle',
            speech: 'Em đã ghi nhận và cập nhật hồ sơ rồi ạ!',
          },
        }));

        pushFeed(agent.id, agent.name, replyText, agent.color);
      }, 650);
    },
    [pushFeed, schedule, stages]
  );

  const handleApproveStage = useCallback(
    (stageId: StageId, note: string) => {
      const idx = STAGE_ORDER.indexOf(stageId);
      const currentAgent = deptAgents.find((a) => a.stageId === stageId)!;
      const nextStageId = STAGE_ORDER[idx + 1];
      const stageTitle = getStageTitle(departmentId, stageId);

      pushFeed(
        'director',
        'Bạn (Art Director)',
        note ? `Đã duyệt ${stageTitle}: "${note}"` : `Đã duyệt bước ${stageTitle} ✓`,
        '#2b241d'
      );

      setStages((prev) =>
        prev.map((s) => {
          if (s.id === stageId) {
            return {
              ...s,
              status: 'approved',
              comments: note
                ? [...s.comments, { author: 'Bạn (Art Director)', text: note, time: nowTime() }]
                : s.comments,
            };
          }
          if (nextStageId && s.id === nextStageId) {
            return { ...s, status: 'working' };
          }
          return s;
        })
      );

      // Final stage celebration!
      if (!nextStageId) {
        setAgentTargets((prev) => {
          const updated = { ...prev };
          for (const a of deptAgents) {
            updated[a.id] = {
              pos: a.reviewPos,
              lookAt: [0, 0, 0.25],
              pose: 'celebrating',
              speech: a.stageId === 'export' ? 'Hoàn thành bản Final! Sẵn sàng bàn giao 🎉' : undefined,
            };
          }
          return updated;
        });
        pushFeed(
          currentAgent.id,
          currentAgent.name,
          'Tuyệt vời! Toàn bộ dự án đã được sếp duyệt Final. Bạn có thể lưu về thư mục máy hoặc tải gói bàn giao ngay!',
          currentAgent.color
        );
        return;
      }

      const nextAgent = deptAgents.find((a) => a.stageId === nextStageId)!;
      const nextStageTitle = getStageTitle(departmentId, nextStageId);
      setActiveStageId(nextStageId);
      setSelectedAgentId(nextAgent.id);

      // Choreography step 1: Current agent walks to hand off to next agent
      const midX = (currentAgent.reviewPos[0] + nextAgent.deskPos[0]) * 0.42;
      const midZ = (currentAgent.reviewPos[2] + nextAgent.deskPos[2]) * 0.42;
      setAgentTargets((prev) => ({
        ...prev,
        [currentAgent.id]: {
          pos: [midX, 0, midZ],
          lookAt: nextAgent.deskPos,
          pose: 'talking',
          speech: `${nextAgent.name} ơi, sếp duyệt ${stageTitle} rồi! Tới lượt bạn nhé!`,
        },
        [nextAgent.id]: {
          pos: nextAgent.deskPos,
          lookAt: [midX, 0, midZ],
          pose: 'talking',
          speech: `Rõ rồi ${currentAgent.name}! Mình bắt tay làm ngay đây!`,
        },
      }));
      pushFeed(
        currentAgent.id,
        currentAgent.name,
        `Bàn giao sang ${nextAgent.name} (${nextStageTitle}).`,
        currentAgent.color
      );

      // Choreography step 2: Previous agent returns to desk, next agent works at desk
      schedule(() => {
        setAgentTargets((prev) => ({
          ...prev,
          [currentAgent.id]: {
            pos: currentAgent.deskPos,
            lookAt: currentAgent.deskLookAt,
            pose: 'idle',
            speech: undefined,
          },
          [nextAgent.id]: {
            pos: nextAgent.deskPos,
            lookAt: nextAgent.deskLookAt,
            pose: 'working',
            speech: `Đang xử lý ${nextStageTitle}…`,
          },
        }));
      }, 1700);

      // Choreography step 3: Next agent finishes draft & walks to central review table waiting for approval
      schedule(() => {
        setStages((prev) =>
          prev.map((s) => (s.id === nextStageId ? { ...s, status: 'waiting_approval' } : s))
        );
        setAgentTargets((prev) => ({
          ...prev,
          [nextAgent.id]: {
            pos: nextAgent.reviewPos,
            lookAt: [0, 0, 0.25],
            pose: 'presenting',
            speech: nextAgent.greeting,
          },
        }));
        pushFeed(nextAgent.id, nextAgent.name, nextAgent.greeting, nextAgent.color);
      }, 3700);
    },
    [departmentId, deptAgents, pushFeed, schedule]
  );

  const handleRequestRevision = useCallback(
    (stageId: StageId, note: string) => {
      const agent = deptAgents.find((a) => a.stageId === stageId)!;
      const stageTitle = getStageTitle(departmentId, stageId);
      pushFeed('director', 'Bạn (Art Director)', `Yêu cầu làm lại ${stageTitle}: "${note}"`, '#b85d3f');

      setStages((prev) =>
        prev.map((s) =>
          s.id === stageId
            ? {
                ...s,
                status: 'working',
                revision: s.revision + 1,
                comments: [...s.comments, { author: 'Bạn (Art Director)', text: `Góp ý chỉnh sửa: ${note}`, time: nowTime() }],
                messages: [
                  ...(s.messages ?? []),
                  {
                    id: `rev-${Date.now()}`,
                    sender: 'director',
                    author: 'Bạn (Giám đốc)',
                    text: `[Yêu cầu làm lại] ${note}`,
                    time: nowTime(),
                    kind: 'feedback',
                  },
                ],
              }
            : s
        )
      );

      setAgentTargets((prev) => ({
        ...prev,
        [agent.id]: {
          pos: agent.deskPos,
          lookAt: agent.deskLookAt,
          pose: 'working',
          speech: 'Em nhận góp ý rồi! Về bàn chỉnh lại ngay ạ…',
        },
      }));

      schedule(() => {
        setStages((prev) =>
          prev.map((s) =>
            s.id === stageId
              ? {
                  ...s,
                  status: 'waiting_approval',
                  messages: [
                    ...(s.messages ?? []),
                    {
                      id: `rev-done-${Date.now()}`,
                      sender: 'agent',
                      author: agent.name,
                      text: `Em đã cập nhật bản v${s.revision} theo góp ý của sếp, mời sếp kiểm tra lại nhé!`,
                      time: nowTime(),
                      kind: 'reply',
                    },
                  ],
                }
              : s
          )
        );
        setAgentTargets((prev) => ({
          ...prev,
          [agent.id]: {
            pos: agent.reviewPos,
            lookAt: [0, 0, 0.25],
            pose: 'presenting',
            speech: 'Em đã chỉnh lại theo ý sếp rồi ạ, mời sếp xem bản mới!',
          },
        }));
        pushFeed(
          agent.id,
          agent.name,
          `Đã cập nhật ${stageTitle} theo góp ý của sếp. Mời sếp duyệt lại!`,
          agent.color
        );
      }, 2600);
    },
    [departmentId, deptAgents, pushFeed, schedule]
  );

  const buildQaSummaryMarkdown = useCallback(() => {
    const blocks = stages
      .map((s) => {
        const userReplies = (s.messages ?? []).filter((m) => m.sender === 'director');
        if (userReplies.length === 0) return '';
        const ag = AGENTS[s.agentId];
        return `### ${s.title} (${ag.name}${ag.sourceAgentSlug ? ` / ${ag.sourceAgentSlug}` : ''})\n${userReplies
          .map((m) => `- **Giám đốc (${m.time}):** ${m.text}`)
          .join('\n')}`;
      })
      .filter(Boolean);
    return blocks.length > 0 ? `\n## Trao đổi & Chỉ đạo trực tiếp trong Studio 3D\n${blocks.join('\n\n')}\n` : '';
  }, [stages]);

  const handleDownloadPackage = useCallback(() => {
    const exportAgent = deptAgents.find((a) => a.stageId === 'export')!;
    const payload = {
      platform: 'Antigravity-First 3D Art Director Studio (0đ)',
      department: DEPARTMENTS[departmentId].name,
      track: template.label,
      exportedAt: new Date().toISOString(),
      brief,
      moodboard,
      layout,
      visual,
      qa: template.qa,
      stages,
      exportProfiles: exportData.profiles.filter((p) => p.selected),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `design-handoff-${trackId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushFeed(exportAgent.id, exportAgent.name, `Đã tải xuống file bàn giao design-handoff-${trackId}.json!`, exportAgent.color);
  }, [brief, departmentId, deptAgents, exportData.profiles, layout, moodboard, pushFeed, stages, template, trackId, visual]);

  const handleDownloadMarkdown = useCallback(() => {
    const exportAgent = deptAgents.find((a) => a.stageId === 'export')!;
    const pinNotes = (visual.pins ?? [])
      .map((p, i) => `- Ghim #${i + 1} (${p.x}%, ${p.y}%): ${p.note}`)
      .join('\n');
    const selectedTools = exportData.profiles
      .filter((p) => p.selected)
      .map((p) => `- **${p.name}** (${p.formats}) — ${p.note}`)
      .join('\n');

    const md = `# ${brief.projectName}
> Phòng ban: **${DEPARTMENTS[departmentId].name}** | Mảng: **${template.label}** | Hạ tầng: **Antigravity-First (0đ)**

## 1. Creative Brief
- **Mục tiêu:** ${brief.clientGoal}
- **Khách hàng mục tiêu:** ${brief.targetAudience}
- **Tone & Mood:** ${brief.toneMood}
- **Hạng mục bàn giao:** ${brief.deliverables}

## 2. Moodboard & Hệ màu
- **Bảng màu HEX:** ${moodboard.palette.join(' · ')}
- **Cặp font:** ${moodboard.fontPairing}
- **Định hướng:** ${moodboard.directionNote}

## 3. Nội dung & Bố cục khung
- **Headline:** ${layout.headline}
- **Subheadline:** ${layout.subheadline}
- **CTA:** ${layout.cta}
- **Cấu trúc:** ${layout.compositionStyle} (${layout.aspectRatio})

## 4. Visual AI Prompt
\`\`\`
${visual.prompt}
\`\`\`
${pinNotes ? `\n### Ghim chỉnh sửa trên ảnh\n${pinNotes}\n` : ''}${buildQaSummaryMarkdown()}
## 5. Gói xuất & Hậu kỳ (ưu tiên Free 0đ)
${selectedTools || '- Chưa chọn gói xuất.'}
`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `creative-brief-${trackId}.md`;
    a.click();
    URL.revokeObjectURL(url);
    pushFeed(exportAgent.id, exportAgent.name, `Đã tải xuống creative-brief-${trackId}.md sẵn sàng dán vào Docs/Notion!`, exportAgent.color);
  }, [brief, buildQaSummaryMarkdown, departmentId, deptAgents, exportData.profiles, layout, moodboard, pushFeed, template.label, trackId, visual.pins, visual.prompt]);

  const handleCopyAntigravityPrompt = useCallback(async () => {
    const exportAgent = deptAgents.find((a) => a.stageId === 'export')!;
    const pinSummary = (visual.pins ?? [])
      .map((p, i) => `#${i + 1} (${p.x}%,${p.y}%): ${p.note}`)
      .join('; ');
    const qaLines = stages
      .flatMap((s) =>
        (s.messages ?? [])
          .filter((m) => m.sender === 'director')
          .map((m) => `  + [${s.title} / ${AGENTS[s.agentId].name}]: ${m.text}`)
      )
      .join('\n');

    const prompt = [
      `Hãy chạy skill art-director-workflow cho dự án "${brief.projectName}" (${DEPARTMENTS[departmentId].name} · ${template.label}):`,
      `- Bước hiện tại trong Studio 3D: ${getStageTitle(departmentId, activeStageId)}`,
      `- Mục tiêu: ${brief.clientGoal}`,
      `- Đối tượng: ${brief.targetAudience}`,
      `- Tone & Mood: ${brief.toneMood}`,
      `- Bảng màu: ${moodboard.palette.join(', ')} | Font: ${moodboard.fontPairing}`,
      `- Bố cục: "${layout.headline}" / "${layout.subheadline}" / CTA "${layout.cta}" (${layout.aspectRatio})`,
      `- Visual Prompt: ${visual.prompt}`,
      pinSummary ? `- Ghim chỉnh sửa trực tiếp trên ảnh: ${pinSummary}` : '',
      qaLines ? `- Câu trả lời & góp ý trực tiếp của tôi trong xưởng 3D:\n${qaLines}` : '',
      `- Xuất bản ưu tiên công cụ 0đ: ${exportData.profiles.filter((p) => p.selected).map((p) => p.name).join(', ')}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // ignore clipboard errors in sandbox
    }
    pushFeed(
      exportAgent.id,
      exportAgent.name,
      'Đã sao chép Prompt tổng hợp (kèm toàn bộ hỏi-đáp & ghim ảnh) để dán chạy trong Antigravity!',
      exportAgent.color
    );
  }, [activeStageId, brief, departmentId, deptAgents, exportData.profiles, layout, moodboard, pushFeed, stages, template.label, visual.pins, visual.prompt]);

  // Auto-save active project to localStorage (0đ client-side persistence)
  useEffect(() => {
    setProjects((prev) => {
      const updated = prev.map((p) =>
        p.id === currentProjectId
          ? {
              ...p,
              departmentId,
              trackId,
              name: brief.projectName || p.name,
              updatedAt: nowTime(),
              stages,
              activeStageId,
              brief,
              moodboard,
              layout,
              visual,
              exportData,
              feed,
            }
          : p
      );
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore quota limits
      }
      return updated;
    });
  }, [activeStageId, brief, currentProjectId, departmentId, exportData, feed, layout, moodboard, stages, trackId, visual]);

  const handleCreateProject = useCallback(
    (newTrackId: DesignTrackId, name: string) => {
      const next = createProjectFromTrack(newTrackId, name);
      setProjects((prev) => [next, ...prev]);
      applyProjectSnapshot(next);
    },
    [applyProjectSnapshot]
  );

  const handleSwitchProject = useCallback(
    (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      if (target) applyProjectSnapshot(target);
    },
    [applyProjectSnapshot, projects]
  );

  const handleDuplicateProject = useCallback(
    (projectId: string) => {
      const source = projects.find((p) => p.id === projectId);
      if (!source) return;
      const copy: SavedProject = {
        ...source,
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${source.name} (Bản sao)`,
        updatedAt: nowTime(),
      };
      setProjects((prev) => [copy, ...prev]);
    },
    [projects]
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((p) => p.id !== projectId);
        if (projectId === currentProjectId && filtered[0]) {
          applyProjectSnapshot(filtered[0]);
        }
        return filtered;
      });
    },
    [applyProjectSnapshot, currentProjectId]
  );

  const hydrateFromFolderSession = useCallback(
    (session: AttachedFolderSession) => {
      setFolderSession(session);
      const firstAgent = deptAgents[0];
      if (session.loadedState) {
        const st = session.loadedState;
        const nextDept: DepartmentId =
          st.departmentId ?? (st.trackId && TRACK_TEMPLATES[st.trackId]?.departmentId) ?? departmentId;
        setDepartmentId(nextDept);
        if (st.trackId && TRACK_TEMPLATES[st.trackId]) setTrackId(st.trackId);
        if (st.brief) setBrief(st.brief);
        if (st.moodboard) setMoodboard(st.moodboard);
        if (st.layout) setLayout(st.layout);
        if (st.visual) setVisual(st.visual);
        if (st.exportData) setExportData(st.exportData);
        if (st.stages && st.stages.length === STAGE_ORDER.length) {
          setStages(st.stages);
          setAgentTargets(buildAgentTargetsForStages(nextDept, st.stages));
        }
        if (st.activeStageId) setActiveStageId(st.activeStageId);
        pushFeed(
          firstAgent.id,
          firstAgent.name,
          `Đã gắn thư mục "${session.folderName}" và khôi phục tiến độ từ studio-state.json!`,
          firstAgent.color
        );
      } else {
        pushFeed(
          firstAgent.id,
          firstAgent.name,
          `Đã gắn thư mục "${session.folderName}" (${session.files.length} file). Mời sếp nạp ảnh hoặc lưu hồ sơ về máy!`,
          firstAgent.color
        );
      }
    },
    [departmentId, deptAgents, pushFeed]
  );

  const handleAttachLocalFolder = useCallback(async () => {
    setIsFolderSyncing(true);
    try {
      const session = await pickLocalFolder();
      hydrateFromFolderSession(session);
    } finally {
      setIsFolderSyncing(false);
    }
  }, [hydrateFromFolderSession]);

  const handleFallbackFolderSelected = useCallback(
    async (files: FileList) => {
      setIsFolderSyncing(true);
      try {
        const session = await parseFallbackFileList(files);
        hydrateFromFolderSession(session);
      } finally {
        setIsFolderSyncing(false);
      }
    },
    [hydrateFromFolderSession]
  );

  const handleRescanLocalFolder = useCallback(async () => {
    if (!folderSession?.handle) return;
    setIsFolderSyncing(true);
    try {
      const rescanned = await rescanAttachedFolder(folderSession.handle);
      setFolderSession((prev) => (prev ? { ...prev, files: rescanned.files } : prev));
      const moodAgent = deptAgents.find((a) => a.stageId === 'moodboard')!;
      pushFeed(
        moodAgent.id,
        moodAgent.name,
        `Đã quét lại thư mục "${folderSession.folderName}" (${rescanned.files.length} file).`,
        moodAgent.color
      );
    } finally {
      setIsFolderSyncing(false);
    }
  }, [deptAgents, folderSession, pushFeed]);

  const handleSaveToLocalFolder = useCallback(async () => {
    if (!folderSession?.handle) {
      throw new Error('Thư mục hiện đang ở chế độ chỉ đọc.');
    }
    setIsFolderSyncing(true);
    try {
      const snapshot: SavedProject = {
        id: currentProjectId,
        departmentId,
        trackId,
        name: brief.projectName,
        updatedAt: new Date().toISOString(),
        stages,
        activeStageId,
        brief,
        moodboard,
        layout,
        visual,
        exportData,
        feed,
      };

      const pinNotes = (visual.pins ?? [])
        .map((p, i) => `- Ghim #${i + 1} (${p.x}%, ${p.y}%): ${p.note}`)
        .join('\n');
      const selectedTools = exportData.profiles
        .filter((p) => p.selected)
        .map((p) => `- **${p.name}** (${p.formats}) — ${p.note}`)
        .join('\n');
      const qaSection = buildQaSummaryMarkdown();

      const briefMarkdown = `# ${brief.projectName}
> Thư mục dự án: **${folderSession.folderName}** | Phòng ban: **${DEPARTMENTS[departmentId].name}** | Mảng: **${template.label}** | Hạ tầng: **Antigravity-First (0đ)**

## 1. Creative Brief
- **Mục tiêu:** ${brief.clientGoal}
- **Khách hàng mục tiêu:** ${brief.targetAudience}
- **Tone & Mood:** ${brief.toneMood}
- **Hạng mục bàn giao:** ${brief.deliverables}

## 2. Moodboard & Hệ màu
- **Bảng màu HEX:** ${moodboard.palette.join(' · ')}
- **Cặp font:** ${moodboard.fontPairing}
- **Định hướng:** ${moodboard.directionNote}

## 3. Nội dung & Bố cục khung
- **Headline:** ${layout.headline}
- **Subheadline:** ${layout.subheadline}
- **CTA:** ${layout.cta}
- **Cấu trúc:** ${layout.compositionStyle} (${layout.aspectRatio})

## 4. Visual AI Prompt
\`\`\`
${visual.prompt}
\`\`\`
${pinNotes ? `\n### Ghim chỉnh sửa trực tiếp trên ảnh\n${pinNotes}\n` : ''}${qaSection}
## 5. Gói xuất & Hậu kỳ (0đ)
${selectedTools || '- Chưa chọn gói xuất.'}
`;

      const activeSt = stages.find((s) => s.id === activeStageId);
      const activeAg = activeSt ? AGENTS[activeSt.agentId] : deptAgents[0];

      const agTask = `# Nhiệm vụ tiếp theo cho Antigravity (Skill: art-director-workflow)

- **Phòng ban:** ${DEPARTMENTS[departmentId].name}
- **Agent phụ trách:** ${activeAg.name}${activeAg.sourceAgentSlug ? ` (${activeAg.sourceAgentSlug})` : ''}
- **Dự án:** ${brief.projectName}
- **Mảng thiết kế:** ${template.label}
- **Bước hiện tại:** ${getStageTitle(departmentId, activeStageId)} (Trạng thái: ${activeSt?.status})
- **Bảng màu HEX:** ${moodboard.palette.join(', ')}
- **Font:** ${moodboard.fontPairing}
- **Prompt tạo hình:** ${visual.prompt}
${pinNotes ? `\n## Các điểm ghim cần chỉnh sửa trên ảnh\n${pinNotes}\n` : ''}${qaSection}
## Yêu cầu cho AI
Hãy đọc tệp \`studio-state.json\` và \`creative-brief.md\` trong thư mục này, thực hiện đúng công đoạn hiện tại bằng vai trò **${activeAg.name}**, lưu file/ảnh kết quả mới vào lại thư mục này và **dừng chờ Giám đốc Sáng tạo duyệt** trước khi sang bước tiếp theo.
`;

      await writeTextFileToFolder(folderSession.handle, 'studio-state.json', JSON.stringify(snapshot, null, 2));
      await writeTextFileToFolder(folderSession.handle, 'creative-brief.md', briefMarkdown);
      await writeTextFileToFolder(folderSession.handle, 'antigravity-task.md', agTask);

      const savedTime = nowTime();
      setFolderLastSavedAt(savedTime);
      const rescanned = await rescanAttachedFolder(folderSession.handle);
      setFolderSession((prev) => (prev ? { ...prev, files: rescanned.files } : prev));
      const exportAgent = deptAgents.find((a) => a.stageId === 'export')!;
      pushFeed(
        exportAgent.id,
        exportAgent.name,
        `Đã lưu trực tiếp studio-state.json, creative-brief.md và antigravity-task.md vào thư mục "${folderSession.folderName}"!`,
        exportAgent.color
      );
    } finally {
      setIsFolderSyncing(false);
    }
  }, [
    activeStageId,
    brief,
    buildQaSummaryMarkdown,
    currentProjectId,
    departmentId,
    deptAgents,
    exportData,
    feed,
    folderSession,
    layout,
    moodboard,
    pushFeed,
    stages,
    template.label,
    trackId,
    visual,
  ]);

  const handleSendImageToMoodboard = useCallback(
    (file: LocalFolderFile) => {
      if (!file.previewUrl) return;
      const moodAgent = deptAgents.find((a) => a.stageId === 'moodboard')!;
      setMoodboard((prev) => ({
        ...prev,
        references: [
          ...(prev.references ?? []),
          { id: `local-${Date.now()}-${Math.random()}`, name: file.name, dataUrl: file.previewUrl! },
        ].slice(0, 12),
      }));
      pushFeed(moodAgent.id, moodAgent.name, `Đã đưa ảnh "${file.name}" từ thư mục máy vào Moodboard!`, moodAgent.color);
    },
    [deptAgents, pushFeed]
  );

  const handleSendImageToVisual = useCallback(
    (file: LocalFolderFile) => {
      if (!file.previewUrl) return;
      const visualAgent = deptAgents.find((a) => a.stageId === 'visual')!;
      const customId = `folder-${Date.now()}`;
      setVisual((prev) => ({
        ...prev,
        selectedVariantId: customId,
        variants: [
          ...prev.variants,
          {
            id: customId,
            label: `Thư mục · ${file.name.slice(0, 14)}`,
            engine: `File máy (${folderSession?.folderName ?? 'Local'})`,
            imageUrl: file.previewUrl!,
            styleNote: `Ảnh gốc lấy trực tiếp từ ${file.relativePath}`,
          },
        ],
      }));
      setActiveStageId('visual');
      setSelectedAgentId(visualAgent.id);
      setDrawerOpen(true);
      pushFeed(
        visualAgent.id,
        visualAgent.name,
        `Đã mở "${file.name}" trên bảng duyệt Visual để sếp góp ý và ghim tọa độ!`,
        visualAgent.color
      );
    },
    [deptAgents, folderSession?.folderName, pushFeed]
  );

  const handleImportAllImagesToMoodboard = useCallback(() => {
    if (!folderSession) return;
    const moodAgent = deptAgents.find((a) => a.stageId === 'moodboard')!;
    const imgs = folderSession.files.filter((f) => f.kind === 'image' && f.previewUrl).slice(0, 9);
    if (imgs.length === 0) return;
    setMoodboard((prev) => ({
      ...prev,
      references: [
        ...(prev.references ?? []),
        ...imgs.map((f) => ({
          id: `bulk-${Date.now()}-${f.relativePath}`,
          name: f.name,
          dataUrl: f.previewUrl!,
        })),
      ].slice(0, 12),
    }));
    pushFeed(
      moodAgent.id,
      moodAgent.name,
      `Đã nạp ${imgs.length} ảnh từ "${folderSession.folderName}" vào Moodboard!`,
      moodAgent.color
    );
  }, [deptAgents, folderSession, pushFeed]);

  const activeStage = useMemo(
    () => stages.find((s) => s.id === activeStageId) ?? stages[0],
    [activeStageId, stages]
  );
  const activeAgent = AGENTS[activeStage.agentId] ?? deptAgents[0];
  const waitingStage = stages.find((s) => s.status === 'waiting_approval');
  const allApproved = stages.every((s) => s.status === 'approved');

  return (
    <div className="studio-shell">
      {/* 3D Isometric Studio Canvas (Same Beloved Layout for Both Departments) */}
      <div className="studio-canvas-wrap">
        <StudioScene
          agents={deptAgents}
          stages={stages}
          activeStageId={activeStageId}
          selectedAgentId={selectedAgentId}
          agentTargets={agentTargets}
          cameraPreset={cameraPreset}
          onSelectAgent={handleSelectAgent}
        />
      </div>

      {/* Top Floating Bar */}
      <header className="top-bar">
        <div className="brand-card">
          <div
            className="brand-mark"
            style={
              departmentId === 'esports'
                ? { background: 'linear-gradient(135deg, #16334a 0%, #1c8596 100%)' }
                : undefined
            }
          >
            {departmentId === 'esports' ? <Gamepad2 size={20} /> : <Palette size={20} />}
          </div>
          <div>
            <h1 className="brand-title">
              {departmentId === 'esports' ? 'Veloce Esports 3D Studio' : 'Xưởng Thiết Kế AI 3D'}
            </h1>
            <div className="brand-sub">
              <span className={`status-dot ${waitingStage ? 'waiting' : ''}`} />
              {allApproved
                ? 'Đã duyệt xong toàn bộ dự án!'
                : waitingStage
                  ? `Chờ bạn duyệt: ${waitingStage.title} (${AGENTS[waitingStage.agentId].name})`
                  : 'Đội agent đang phối hợp xử lý…'}
            </div>
          </div>
        </div>

        <div className="top-actions">
          {/* 2-Department Switcher */}
          <div className="dept-switcher" role="tablist" aria-label="Chọn phòng ban Studio">
            <button
              type="button"
              role="tab"
              aria-selected={departmentId === 'design'}
              className={`dept-tab ${departmentId === 'design' ? 'active' : ''}`}
              onClick={() => handleSwitchDepartment('design')}
            >
              <Palette size={13} /> Phòng Thiết Kế
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={departmentId === 'esports'}
              className={`dept-tab esports ${departmentId === 'esports' ? 'active' : ''}`}
              onClick={() => handleSwitchDepartment('esports')}
            >
              <Gamepad2 size={13} /> Phòng Esports
            </button>
          </div>

          <div className="track-select-wrap">
            <Layers size={14} color="var(--terracotta)" />
            <select
              className="track-select"
              value={trackId}
              onChange={(e) => resetStudioForTrack(e.target.value as DesignTrackId)}
              aria-label="Chọn mảng thiết kế"
            >
              {deptTracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className={`pill-btn ${folderSession ? 'folder-connected' : ''}`}
            onClick={() => setShowLocalFolder(true)}
            title="Gắn thẳng thư mục dự án từ ổ cứng máy tính (Đọc & Ghi 0đ)"
          >
            <HardDrive size={14} />
            {folderSession ? `📁 ${folderSession.folderName}` : 'Thư mục máy'}
          </button>

          <button
            type="button"
            className="pill-btn"
            onClick={() => setShowProjects(true)}
            title="Quản lý & chuyển đổi nhiều dự án (tự lưu localStorage)"
          >
            <FolderOpen size={14} />
            Dự án ({projects.length})
          </button>

          <button
            type="button"
            className="pill-btn"
            onClick={() => setShowSettings(true)}
            title="Cấu hình hạ tầng Antigravity 0đ"
          >
            <Settings2 size={14} />
            Antigravity · 0đ
          </button>

          <button
            type="button"
            className="pill-btn"
            onClick={() => resetStudioForTrack(trackId)}
            title="Chạy lại từ đầu"
          >
            <RotateCcw size={14} />
            Làm mới
          </button>

          <button
            type="button"
            className={`pill-btn ${drawerOpen ? 'active' : 'primary'}`}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <UserCheck size={14} />
            {drawerOpen ? 'Ẩn bảng duyệt' : 'Mở bảng duyệt'}
          </button>
        </div>
      </header>

      {/* Compact Live Studio Feed */}
      <aside className="feed-panel">
        <div className="feed-header">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <MessageCircle size={13} /> Hoạt động Studio
          </span>
          <span style={{ color: 'var(--sage)', fontSize: 10.5 }}>
            {DEPARTMENTS[departmentId].badge} · Live
          </span>
        </div>
        <div className="feed-list">
          {feed.map((entry) => (
            <div key={entry.id} className="feed-item">
              <div className="feed-avatar" style={{ background: entry.color }}>
                {entry.author[0]}
              </div>
              <div>
                <span className="feed-author">{entry.author}</span>
                <span>{entry.text}</span>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Camera View Presets */}
      <div className="camera-bar">
        <button
          type="button"
          className={`cam-btn ${cameraPreset === 'overview' ? 'active' : ''}`}
          onClick={() => setCameraPreset('overview')}
        >
          <Compass size={13} /> Toàn cảnh
        </button>
        <button
          type="button"
          className={`cam-btn ${cameraPreset === 'review' ? 'active' : ''}`}
          onClick={() => setCameraPreset('review')}
        >
          <Users size={13} /> Bàn duyệt
        </button>
        <button
          type="button"
          className={`cam-btn ${cameraPreset === 'follow' ? 'active' : ''}`}
          onClick={() => setCameraPreset('follow')}
        >
          <Eye size={13} /> Theo dõi {activeAgent.name}
        </button>
      </div>

      {/* Right Human-in-the-Loop Review Drawer */}
      {drawerOpen && (
        <ReviewDrawer
          stage={activeStage}
          agent={activeAgent}
          brief={brief}
          moodboard={moodboard}
          layout={layout}
          visual={visual}
          qa={template.qa}
          exportData={exportData}
          onClose={() => setDrawerOpen(false)}
          onChangeBrief={setBrief}
          onChangeMoodboard={setMoodboard}
          onChangeLayout={setLayout}
          onChangeVisual={setVisual}
          onChangeExport={setExportData}
          onSendMessage={handleSendMessage}
          onApprove={handleApproveStage}
          onRequestRevision={handleRequestRevision}
          onDownloadPackage={handleDownloadPackage}
          onDownloadMarkdown={handleDownloadMarkdown}
          onCopyAntigravityPrompt={handleCopyAntigravityPrompt}
        />
      )}

      {/* Bottom 6-Stage Workflow Stepper */}
      <nav className="stepper-dock" aria-label="Tiến trình quy trình thiết kế">
        {stages.map((s, idx) => {
          const agent = AGENTS[s.agentId] ?? deptAgents[idx];
          const stateLabel =
            s.status === 'approved'
              ? 'Đã duyệt'
              : s.status === 'waiting_approval'
                ? 'Chờ duyệt!'
                : s.status === 'working'
                  ? 'Đang làm…'
                  : 'Chờ tới lượt';
          return (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className={`step-node ${s.id === activeStageId ? 'active' : ''} ${s.status}`}
                onClick={() => {
                  setActiveStageId(s.id);
                  setSelectedAgentId(s.agentId);
                  setDrawerOpen(true);
                }}
              >
                <div
                  className="step-dot"
                  style={{
                    background: s.status === 'locked' ? '#b8afa4' : agent.color,
                  }}
                >
                  {s.status === 'approved' ? <Check size={13} strokeWidth={3} /> : idx + 1}
                </div>
                <div className="step-meta">
                  <span className="step-title">{s.title}</span>
                  <span className="step-state">
                    {agent.name} · {stateLabel}
                  </span>
                </div>
              </button>
              {idx < stages.length - 1 && <div className="step-connector" />}
            </div>
          );
        })}
      </nav>

      {/* Antigravity-First 0đ Infrastructure Modal */}
      {showSettings && <ApiSettingsModal onClose={() => setShowSettings(false)} />}

      {/* Multi-Project Manager Modal (localStorage 0đ) */}
      {showProjects && (
        <ProjectsModal
          projects={projects}
          currentProjectId={currentProjectId}
          onClose={() => setShowProjects(false)}
          onSwitchProject={handleSwitchProject}
          onCreateProject={handleCreateProject}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
        />
      )}

      {/* Local Computer Folder Mount Modal (File System Access API · 0đ) */}
      {showLocalFolder && (
        <LocalFolderModal
          session={folderSession}
          lastSavedAt={folderLastSavedAt}
          isSyncing={isFolderSyncing}
          onClose={() => setShowLocalFolder(false)}
          onAttachFolder={handleAttachLocalFolder}
          onFallbackFolderSelected={handleFallbackFolderSelected}
          onRescanFolder={handleRescanLocalFolder}
          onSaveToFolder={handleSaveToLocalFolder}
          onDisconnect={() => {
            setFolderSession(null);
            setFolderLastSavedAt(null);
          }}
          onSendImageToMoodboard={handleSendImageToMoodboard}
          onSendImageToVisual={handleSendImageToVisual}
          onImportAllImagesToMoodboard={handleImportAllImagesToMoodboard}
        />
      )}
    </div>
  );
}

export default App;
