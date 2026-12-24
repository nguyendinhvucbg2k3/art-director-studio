import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Eye,
  FolderOpen,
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
  AGENT_LIST,
  STAGE_ORDER,
  STAGE_TITLES,
  TRACK_TEMPLATES,
} from './data/workflowData';
import type {
  AgentId,
  AgentPose,
  BriefData,
  CameraPreset,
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

function buildInitialStages(): StageState[] {
  return STAGE_ORDER.map((id, idx) => {
    const agent = AGENT_LIST.find((a) => a.stageId === id)!;
    return {
      id,
      title: STAGE_TITLES[id],
      agentId: agent.id,
      status: idx === 0 ? 'waiting_approval' : 'locked',
      revision: 1,
      comments: [],
    };
  });
}

function buildInitialAgentTargets(): Record<AgentId, AgentRuntime> {
  const map = {} as Record<AgentId, AgentRuntime>;
  for (const agent of AGENT_LIST) {
    if (agent.id === 'mina') {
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

const AMBIENT_LINES: { from: AgentId; to: AgentId; msg: string }[] = [
  { from: 'lumi', to: 'bo', msg: 'Mình thấy tông đất nung phối giấy kem dịu mắt cực!' },
  { from: 'piko', to: 'taro', msg: 'Lát nữa bạn nhớ soi giúp tớ ánh sáng viền nhé!' },
  { from: 'kiri', to: 'lumi', msg: 'File xuất đợt này có bản Canva Free cho khách luôn nha.' },
  { from: 'bo', to: 'mina', msg: 'Brief rõ ràng thì lên bố cục nhanh hẳn luôn đó Mina!' },
];

const STORAGE_KEY = 'art-director-studio-projects-v1';

function createProjectFromTrack(trackId: DesignTrackId, customName?: string): SavedProject {
  const tpl = TRACK_TEMPLATES[trackId];
  const name = customName?.trim() || tpl.brief.projectName;
  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    trackId,
    name,
    updatedAt: nowTime(),
    stages: buildInitialStages(),
    activeStageId: 'brief',
    brief: { ...tpl.brief, projectName: name },
    moodboard: { ...tpl.moodboard, references: [] },
    layout: { ...tpl.layout },
    visual: { ...tpl.visual, pins: [] },
    exportData: { ...tpl.exportData },
    feed: [
      {
        id: `init-${Date.now()}`,
        agentId: 'mina',
        author: 'Mina',
        text: `Chào Giám đốc! Em đã soạn xong Creative Brief cho "${name}", mời sếp duyệt ạ.`,
        time: nowTime(),
        color: AGENTS.mina.color,
      },
    ],
  };
}

function loadInitialProjects(): SavedProject[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedProject[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [createProjectFromTrack('brand')];
}

export function App() {
  const [projects, setProjects] = useState<SavedProject[]>(() => loadInitialProjects());
  const [currentProjectId, setCurrentProjectId] = useState<string>(() => loadInitialProjects()[0].id);
  const initialProject = projects.find((p) => p.id === currentProjectId) ?? projects[0];

  const [trackId, setTrackId] = useState<DesignTrackId>(initialProject.trackId);
  const template = TRACK_TEMPLATES[trackId];

  const [stages, setStages] = useState<StageState[]>(initialProject.stages);
  const [activeStageId, setActiveStageId] = useState<StageId>(initialProject.activeStageId);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(AGENTS[initialProject.stages.find((s) => s.id === initialProject.activeStageId)?.agentId ?? 'mina'].id);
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
  const [agentTargets, setAgentTargets] = useState<Record<AgentId, AgentRuntime>>(() =>
    buildInitialAgentTargets()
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

  const pushFeed = useCallback((agentId: AgentId | 'director', author: string, text: string, color: string) => {
    setFeed((prev) => [
      { id: `${Date.now()}-${Math.random()}`, agentId, author, text, time: nowTime(), color },
      ...prev.slice(0, 18),
    ]);
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Subtle ambient life so idle agents feel natural in the studio
  useEffect(() => {
    let idx = 0;
    const interval = window.setInterval(() => {
      const sample = AMBIENT_LINES[idx % AMBIENT_LINES.length];
      idx += 1;
      setAgentTargets((prev) => {
        const fromState = prev[sample.from];
        if (!fromState || fromState.pose !== 'idle') return prev;
        return {
          ...prev,
          [sample.from]: {
            ...fromState,
            lookAt: prev[sample.to].pos,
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
  }, [schedule]);

  const resetStudioForTrack = useCallback(
    (nextTrackId: DesignTrackId) => {
      clearAllTimers();
      const nextTemplate = TRACK_TEMPLATES[nextTrackId];
      setTrackId(nextTrackId);
      setBrief(nextTemplate.brief);
      setMoodboard(nextTemplate.moodboard);
      setLayout(nextTemplate.layout);
      setVisual(nextTemplate.visual);
      setExportData(nextTemplate.exportData);
      setStages(buildInitialStages());
      setActiveStageId('brief');
      setSelectedAgentId('mina');
      setDrawerOpen(true);
      setAgentTargets(buildInitialAgentTargets());
      setFeed([
        {
          id: `${Date.now()}-reset`,
          agentId: 'mina',
          author: 'Mina',
          text: `Đã khởi tạo dự án mới: "${nextTemplate.brief.projectName}". Mời sếp duyệt Brief nhé!`,
          time: nowTime(),
          color: AGENTS.mina.color,
        },
      ]);
    },
    [clearAllTimers]
  );

  const handleSelectAgent = useCallback((agentId: AgentId) => {
    const agent = AGENTS[agentId];
    setSelectedAgentId(agentId);
    setActiveStageId(agent.stageId);
    setDrawerOpen(true);
  }, []);

  const handleApproveStage = useCallback(
    (stageId: StageId, note: string) => {
      const idx = STAGE_ORDER.indexOf(stageId);
      const currentAgent = AGENT_LIST.find((a) => a.stageId === stageId)!;
      const nextStageId = STAGE_ORDER[idx + 1];

      pushFeed(
        'director',
        'Bạn (Art Director)',
        note ? `Đã duyệt ${STAGE_TITLES[stageId]}: "${note}"` : `Đã duyệt bước ${STAGE_TITLES[stageId]} ✓`,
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
          for (const a of AGENT_LIST) {
            updated[a.id] = {
              pos: a.reviewPos,
              lookAt: [0, 0, 0.25],
              pose: 'celebrating',
              speech: a.id === 'kiri' ? 'Hoàn thành bản Final! Sẵn sàng bàn giao 🎉' : undefined,
            };
          }
          return updated;
        });
        pushFeed(
          'kiri',
          'Kiri',
          'Tuyệt vời! Toàn bộ dự án đã được sếp duyệt Final. Bạn có thể tải gói bàn giao ngay!',
          AGENTS.kiri.color
        );
        return;
      }

      const nextAgent = AGENT_LIST.find((a) => a.stageId === nextStageId)!;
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
          speech: `${nextAgent.name} ơi, sếp duyệt ${STAGE_TITLES[stageId]} rồi! Tới lượt bạn nhé!`,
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
        `Bàn giao sang ${nextAgent.name} (${STAGE_TITLES[nextStageId]}).`,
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
            speech: `Đang xử lý ${STAGE_TITLES[nextStageId]}…`,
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
    [pushFeed, schedule]
  );

  const handleRequestRevision = useCallback(
    (stageId: StageId, note: string) => {
      const agent = AGENT_LIST.find((a) => a.stageId === stageId)!;
      pushFeed('director', 'Bạn (Art Director)', `Yêu cầu làm lại ${STAGE_TITLES[stageId]}: "${note}"`, '#b85d3f');

      setStages((prev) =>
        prev.map((s) =>
          s.id === stageId
            ? {
                ...s,
                status: 'working',
                revision: s.revision + 1,
                comments: [...s.comments, { author: 'Bạn (Art Director)', text: `Góp ý chỉnh sửa: ${note}`, time: nowTime() }],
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
          prev.map((s) => (s.id === stageId ? { ...s, status: 'waiting_approval' } : s))
        );
        setAgentTargets((prev) => ({
          ...prev,
          [agent.id]: {
            pos: agent.reviewPos,
            lookAt: [0, 0, 0.25],
            pose: 'presenting',
            speech: `Em đã chỉnh lại theo ý sếp rồi ạ, mời sếp xem bản mới!`,
          },
        }));
        pushFeed(
          agent.id,
          agent.name,
          `Đã cập nhật ${STAGE_TITLES[stageId]} theo góp ý của sếp. Mời sếp duyệt lại!`,
          agent.color
        );
      }, 2600);
    },
    [pushFeed, schedule]
  );

  const handleDownloadPackage = useCallback(() => {
    const payload = {
      platform: 'Antigravity-First 3D Art Director Studio (0đ)',
      track: template.label,
      exportedAt: new Date().toISOString(),
      brief,
      moodboard,
      layout,
      visual,
      qa: template.qa,
      exportProfiles: exportData.profiles.filter((p) => p.selected),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `design-handoff-${trackId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushFeed('kiri', 'Kiri', `Đã tải xuống file bàn giao design-handoff-${trackId}.json!`, AGENTS.kiri.color);
  }, [brief, exportData.profiles, layout, moodboard, pushFeed, template, trackId, visual]);

  const handleDownloadMarkdown = useCallback(() => {
    const pinNotes = (visual.pins ?? [])
      .map((p, i) => `- Ghim #${i + 1} (${p.x}%, ${p.y}%): ${p.note}`)
      .join('\n');
    const selectedTools = exportData.profiles
      .filter((p) => p.selected)
      .map((p) => `- **${p.name}** (${p.formats}) — ${p.note}`)
      .join('\n');

    const md = `# ${brief.projectName}
> Mảng thiết kế: **${template.label}** | Nền tảng: **Antigravity-First (0đ)**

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
${pinNotes ? `\n### Ghim chỉnh sửa trên ảnh\n${pinNotes}\n` : ''}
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
    pushFeed('kiri', 'Kiri', `Đã tải xuống creative-brief-${trackId}.md sẵn sàng dán vào Docs/Notion!`, AGENTS.kiri.color);
  }, [brief, exportData.profiles, layout, moodboard, pushFeed, template.label, trackId, visual.pins, visual.prompt]);

  const handleCopyAntigravityPrompt = useCallback(async () => {
    const pinSummary = (visual.pins ?? [])
      .map((p, i) => `#${i + 1} (${p.x}%,${p.y}%): ${p.note}`)
      .join('; ');
    const prompt = [
      `Hãy tiếp tục dự án thiết kế đồ họa "${brief.projectName}" (${template.label}) theo đúng quy trình 6 chốt duyệt Human-in-the-Loop:`,
      `- Mục tiêu: ${brief.clientGoal}`,
      `- Đối tượng: ${brief.targetAudience}`,
      `- Tone & Mood: ${brief.toneMood}`,
      `- Bảng màu: ${moodboard.palette.join(', ')} | Font: ${moodboard.fontPairing}`,
      `- Bố cục: "${layout.headline}" / "${layout.subheadline}" / CTA "${layout.cta}" (${layout.aspectRatio})`,
      `- Visual Prompt: ${visual.prompt}`,
      pinSummary ? `- Ghim chỉnh sửa trực tiếp trên ảnh: ${pinSummary}` : '',
      `- Xuất bản ưu tiên công cụ 0đ: ${exportData.profiles.filter((p) => p.selected).map((p) => p.name).join(', ')}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // ignore clipboard errors in sandbox
    }
    pushFeed('kiri', 'Kiri', 'Đã sao chép Prompt tổng hợp để bạn dán chạy miễn phí ngay trong Antigravity!', AGENTS.kiri.color);
  }, [brief, exportData.profiles, layout, moodboard, pushFeed, template.label, visual.pins, visual.prompt]);

  // Auto-save active project to localStorage (0đ client-side persistence)
  useEffect(() => {
    setProjects((prev) => {
      const updated = prev.map((p) =>
        p.id === currentProjectId
          ? {
              ...p,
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
        // ignore quota limits if very large images uploaded
      }
      return updated;
    });
  }, [activeStageId, brief, currentProjectId, exportData, feed, layout, moodboard, stages, trackId, visual]);

  const applyProjectSnapshot = useCallback(
    (proj: SavedProject) => {
      clearAllTimers();
      setCurrentProjectId(proj.id);
      setTrackId(proj.trackId);
      setStages(proj.stages);
      setActiveStageId(proj.activeStageId);
      setBrief(proj.brief);
      setMoodboard(proj.moodboard);
      setLayout(proj.layout);
      setVisual(proj.visual);
      setExportData(proj.exportData);
      setFeed(proj.feed);
      const activeSt = proj.stages.find((s) => s.id === proj.activeStageId) ?? proj.stages[0];
      setSelectedAgentId(activeSt.agentId);
      const targets = {} as Record<AgentId, AgentRuntime>;
      for (const a of AGENT_LIST) {
        const st = proj.stages.find((s) => s.id === a.stageId);
        if (st?.status === 'waiting_approval') {
          targets[a.id] = { pos: a.reviewPos, lookAt: [0, 0, 0.25], pose: 'presenting', speech: a.greeting };
        } else {
          targets[a.id] = { pos: a.deskPos, lookAt: a.deskLookAt, pose: 'idle' };
        }
      }
      setAgentTargets(targets);
      setDrawerOpen(true);
    },
    [clearAllTimers]
  );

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
      if (session.loadedState) {
        const st = session.loadedState;
        if (st.trackId && TRACK_TEMPLATES[st.trackId]) setTrackId(st.trackId);
        if (st.brief) setBrief(st.brief);
        if (st.moodboard) setMoodboard(st.moodboard);
        if (st.layout) setLayout(st.layout);
        if (st.visual) setVisual(st.visual);
        if (st.exportData) setExportData(st.exportData);
        if (st.stages && st.stages.length === STAGE_ORDER.length) setStages(st.stages);
        if (st.activeStageId) setActiveStageId(st.activeStageId);
        pushFeed(
          'mina',
          'Mina',
          `Đã gắn thư mục "${session.folderName}" và khôi phục tiến độ từ studio-state.json!`,
          AGENTS.mina.color
        );
      } else {
        pushFeed(
          'mina',
          'Mina',
          `Đã gắn thư mục "${session.folderName}" (${session.files.length} file). Mời sếp nạp ảnh hoặc lưu hồ sơ về máy!`,
          AGENTS.mina.color
        );
      }
    },
    [pushFeed]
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
      pushFeed(
        'lumi',
        'Lumi',
        `Đã quét lại thư mục "${folderSession.folderName}" (${rescanned.files.length} file).`,
        AGENTS.lumi.color
      );
    } finally {
      setIsFolderSyncing(false);
    }
  }, [folderSession, pushFeed]);

  const handleSaveToLocalFolder = useCallback(async () => {
    if (!folderSession?.handle) {
      throw new Error('Thư mục hiện đang ở chế độ chỉ đọc.');
    }
    setIsFolderSyncing(true);
    try {
      const snapshot: SavedProject = {
        id: currentProjectId,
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

      const briefMarkdown = `# ${brief.projectName}
> Thư mục dự án: **${folderSession.folderName}** | Mảng: **${template.label}** | Hạ tầng: **Antigravity-First (0đ)**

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
${pinNotes ? `\n### Ghim chỉnh sửa trực tiếp trên ảnh\n${pinNotes}\n` : ''}
## 5. Gói xuất & Hậu kỳ (0đ)
${selectedTools || '- Chưa chọn gói xuất.'}
`;

      const agTask = `# Nhiệm vụ tiếp theo cho Antigravity (Skill: art-director-workflow)

- **Dự án:** ${brief.projectName}
- **Mảng thiết kế:** ${template.label}
- **Bước hiện tại:** ${STAGE_TITLES[activeStageId]} (Trạng thái: ${stages.find((s) => s.id === activeStageId)?.status})
- **Bảng màu HEX:** ${moodboard.palette.join(', ')}
- **Font:** ${moodboard.fontPairing}
- **Prompt tạo hình:** ${visual.prompt}
${pinNotes ? `\n## Các điểm ghim cần chỉnh sửa trên ảnh\n${pinNotes}\n` : ''}
## Yêu cầu cho AI
Hãy đọc tệp \`studio-state.json\` và \`creative-brief.md\` trong thư mục này, thực hiện đúng công đoạn hiện tại, lưu file/ảnh kết quả mới vào lại thư mục này và **dừng chờ Giám đốc Sáng tạo duyệt** trước khi sang bước tiếp theo.
`;

      await writeTextFileToFolder(folderSession.handle, 'studio-state.json', JSON.stringify(snapshot, null, 2));
      await writeTextFileToFolder(folderSession.handle, 'creative-brief.md', briefMarkdown);
      await writeTextFileToFolder(folderSession.handle, 'antigravity-task.md', agTask);

      const savedTime = nowTime();
      setFolderLastSavedAt(savedTime);
      const rescanned = await rescanAttachedFolder(folderSession.handle);
      setFolderSession((prev) => (prev ? { ...prev, files: rescanned.files } : prev));
      pushFeed(
        'kiri',
        'Kiri',
        `Đã lưu trực tiếp studio-state.json, creative-brief.md và antigravity-task.md vào thư mục "${folderSession.folderName}"!`,
        AGENTS.kiri.color
      );
    } finally {
      setIsFolderSyncing(false);
    }
  }, [
    activeStageId,
    brief,
    currentProjectId,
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
      setMoodboard((prev) => ({
        ...prev,
        references: [
          ...(prev.references ?? []),
          { id: `local-${Date.now()}-${Math.random()}`, name: file.name, dataUrl: file.previewUrl! },
        ].slice(0, 12),
      }));
      pushFeed('lumi', 'Lumi', `Đã đưa ảnh "${file.name}" từ thư mục máy vào Moodboard!`, AGENTS.lumi.color);
    },
    [pushFeed]
  );

  const handleSendImageToVisual = useCallback(
    (file: LocalFolderFile) => {
      if (!file.previewUrl) return;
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
      setSelectedAgentId('piko');
      setDrawerOpen(true);
      pushFeed('piko', 'Piko', `Đã mở "${file.name}" trên bảng duyệt Visual để sếp góp ý và ghim tọa độ!`, AGENTS.piko.color);
    },
    [folderSession?.folderName, pushFeed]
  );

  const handleImportAllImagesToMoodboard = useCallback(() => {
    if (!folderSession) return;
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
    pushFeed('lumi', 'Lumi', `Đã nạp ${imgs.length} ảnh từ "${folderSession.folderName}" vào Moodboard!`, AGENTS.lumi.color);
  }, [folderSession, pushFeed]);

  const activeStage = useMemo(
    () => stages.find((s) => s.id === activeStageId) ?? stages[0],
    [activeStageId, stages]
  );
  const activeAgent = AGENTS[activeStage.agentId];
  const waitingStage = stages.find((s) => s.status === 'waiting_approval');
  const allApproved = stages.every((s) => s.status === 'approved');

  return (
    <div className="studio-shell">
      {/* 3D Isometric Studio Canvas */}
      <div className="studio-canvas-wrap">
        <StudioScene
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
          <div className="brand-mark">
            <Palette size={20} />
          </div>
          <div>
            <h1 className="brand-title">Xưởng Thiết Kế AI 3D</h1>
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
          <div className="track-select-wrap">
            <Layers size={14} color="var(--terracotta)" />
            <select
              className="track-select"
              value={trackId}
              onChange={(e) => resetStudioForTrack(e.target.value as DesignTrackId)}
              aria-label="Chọn mảng thiết kế"
            >
              {Object.values(TRACK_TEMPLATES).map((t) => (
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
          <span style={{ color: 'var(--sage)', fontSize: 10.5 }}>6 Agents · Live</span>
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
          const agent = AGENTS[s.agentId];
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
