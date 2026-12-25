import { useState, type ChangeEvent, type MouseEvent } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
  MessageSquarePlus,
  AlertCircle,
  Copy,
  Check,
  MapPin,
  Upload,
  FileText,
  Trash2,
  Send,
  MessageCircle,
} from 'lucide-react';
import type {
  AgentProfile,
  BriefData,
  ExportData,
  LayoutData,
  MoodboardData,
  QAData,
  StageId,
  StageState,
  VisualData,
} from '../types/studio';

interface ReviewDrawerProps {
  stage: StageState;
  agent: AgentProfile;
  brief: BriefData;
  moodboard: MoodboardData;
  layout: LayoutData;
  visual: VisualData;
  qa: QAData;
  exportData: ExportData;
  onClose: () => void;
  onChangeBrief: (next: BriefData) => void;
  onChangeMoodboard: (next: MoodboardData) => void;
  onChangeLayout: (next: LayoutData) => void;
  onChangeVisual: (next: VisualData) => void;
  onChangeExport: (next: ExportData) => void;
  onSendMessage: (stageId: StageId, text: string) => void;
  onApprove: (stageId: StageId, note: string) => void;
  onRequestRevision: (stageId: StageId, note: string) => void;
  onDownloadPackage: () => void;
  onDownloadMarkdown: () => void;
  onCopyAntigravityPrompt: () => void;
}

const STATUS_LABELS: Record<StageState['status'], string> = {
  locked: 'Chưa tới lượt',
  working: 'Đang thực hiện…',
  waiting_approval: 'Chờ bạn duyệt',
  approved: 'Đã duyệt',
};

const QUICK_CHIPS = [
  'Tăng khoảng thở (whitespace)',
  'Làm màu ấm & dịu hơn',
  'Nhấn mạnh thứ tự thị giác',
  'Giảm bớt chi tiết rối',
];

function hexToLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = hexToLuminance(hexA);
  const l2 = hexToLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export function ReviewDrawer({
  stage,
  agent,
  brief,
  moodboard,
  layout,
  visual,
  qa,
  exportData,
  onClose,
  onChangeBrief,
  onChangeMoodboard,
  onChangeLayout,
  onChangeVisual,
  onChangeExport,
  onSendMessage,
  onApprove,
  onRequestRevision,
  onDownloadPackage,
  onDownloadMarkdown,
  onCopyAntigravityPrompt,
}: ReviewDrawerProps) {
  const [feedback, setFeedback] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [regenNotice, setRegenNotice] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [pinMode, setPinMode] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  const canAct = stage.status === 'waiting_approval' || stage.status === 'approved';
  const selectedVariant =
    visual.variants.find((v) => v.id === visual.selectedVariantId) ?? visual.variants[0];
  const pins = visual.pins ?? [];
  const references = moodboard.references ?? [];

  const contrastBg = moodboard.palette[0] ?? '#F4EDE2';
  const contrastFg = moodboard.palette[moodboard.palette.length - 1] ?? '#2B241D';
  const contrastRatio = getContrastRatio(contrastBg, contrastFg);
  const contrastLabel = contrastRatio >= 7 ? 'AAA Rất tốt' : contrastRatio >= 4.5 ? 'AA Đạt chuẩn' : 'Cần tăng tương phản';

  const handleRegenerateVisual = () => {
    const idx = visual.variants.findIndex((v) => v.id === visual.selectedVariantId);
    const nextVariant = visual.variants[(idx + 1) % visual.variants.length];
    onChangeVisual({ ...visual, selectedVariantId: nextVariant.id });
    setRegenNotice(true);
    setTimeout(() => setRegenNotice(false), 1800);
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // ignore clipboard restrictions in headless contexts
    }
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1300);
  };

  const handleUploadMoodRefs = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6);
    if (!files.length) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const nextRef = {
          id: `${Date.now()}-${Math.random()}`,
          name: file.name,
          dataUrl: reader.result,
        };
        onChangeMoodboard({
          ...moodboard,
          references: [...(moodboard.references ?? []), nextRef].slice(0, 9),
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleUploadVisualDraft = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const customId = `custom-${Date.now()}`;
      onChangeVisual({
        ...visual,
        selectedVariantId: customId,
        variants: [
          ...visual.variants,
          {
            id: customId,
            label: `Bản của bạn · ${file.name.slice(0, 14)}`,
            engine: 'Tải lên từ máy',
            imageUrl: reader.result,
            styleNote: 'Ảnh tham chiếu/bản thảo do chính bạn tải lên để duyệt trực tiếp.',
          },
        ],
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!pinMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const nextPin = {
      id: `pin-${Date.now()}`,
      x: Math.max(4, Math.min(96, x)),
      y: Math.max(4, Math.min(96, y)),
      note: 'Chỉnh vùng này rõ và cân đối hơn',
    };
    onChangeVisual({ ...visual, pins: [...pins, nextPin] });
  };

  const handleRequestWithPins = () => {
    const pinSummary =
      stage.id === 'visual' && pins.length > 0
        ? ` | Ghim trên ảnh: ${pins.map((p, i) => `#${i + 1} (${p.x}%,${p.y}%): ${p.note}`).join('; ')}`
        : '';
    const baseNote =
      feedback.trim() || 'Vui lòng tinh chỉnh lại bố cục và sắc độ cho tinh tế hơn.';
    onRequestRevision(stage.id, `${baseNote}${pinSummary}`);
    setFeedback('');
  };

  const handleCopyPromptClick = () => {
    onCopyAntigravityPrompt();
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), 1800);
  };

  return (
    <aside className="review-drawer" aria-label="Bảng duyệt của Giám đốc Sáng tạo">
      <div className="drawer-header">
        <div className="drawer-agent-row">
          <div className="drawer-avatar" style={{ background: agent.color }}>
            {agent.name[0]}
          </div>
          <div>
            <div className="drawer-title">
              {stage.title} · {agent.name}
            </div>
            <div className="drawer-subtitle">
              <span>{agent.role}</span>
              <span className="rev-tag">v{stage.revision}</span>
              <span className={`status-tag ${stage.status}`}>{STATUS_LABELS[stage.status]}</span>
            </div>
          </div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} title="Đóng bảng">
          <X size={18} />
        </button>
      </div>

      <div className="drawer-body">
        {stage.status === 'working' && (
          <div className="comment-box" style={{ background: 'var(--teal-soft)', borderColor: 'rgba(69,142,152,0.3)' }}>
            <strong>{agent.name}</strong> đang làm việc tại bàn và sẽ mang bản thảo ra bàn duyệt trung tâm ngay khi xong…
          </div>
        )}

        {/* Interactive Direct Q&A with Current Agent */}
        <section className="qa-thread-card" aria-label={`Hỏi đáp trực tiếp với ${agent.name}`}>
          <div className="qa-thread-header">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MessageCircle size={13} color={agent.color} />
              Trao đổi trực tiếp với {agent.name}
            </span>
            {agent.sourceAgentSlug && (
              <span className="qa-slug-pill">{agent.sourceAgentSlug}</span>
            )}
          </div>

          <div className="qa-messages">
            {(stage.messages ?? []).map((msg) => (
              <div key={msg.id} className={`qa-bubble ${msg.sender}`}>
                <div className="qa-bubble-meta">
                  <strong>{msg.author}</strong>
                  <span>{msg.time}</span>
                </div>
                <div>{msg.text}</div>
              </div>
            ))}
          </div>

          <div className="qa-quick-answers">
            {agent.quickAnswers.map((ans) => (
              <button
                key={ans}
                type="button"
                className="qa-answer-chip"
                onClick={() => onSendMessage(stage.id, ans)}
              >
                {ans}
              </button>
            ))}
          </div>

          <form
            className="qa-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              const clean = replyDraft.trim();
              if (!clean) return;
              onSendMessage(stage.id, clean);
              setReplyDraft('');
            }}
          >
            <input
              className="field-input"
              style={{ padding: '7px 10px', fontSize: 12 }}
              placeholder={`Trả lời câu hỏi hoặc góp ý trực tiếp cho ${agent.name}…`}
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
            />
            <button
              type="submit"
              className="qa-send-btn"
              disabled={!replyDraft.trim()}
              title="Gửi câu trả lời cho Agent"
            >
              <Send size={14} />
            </button>
          </form>
        </section>

        {/* STAGE 1: BRIEF */}
        {stage.id === 'brief' && (
          <>
            <div className="field-group">
              <label className="section-label">Tên dự án</label>
              <input
                className="field-input"
                value={brief.projectName}
                onChange={(e) => onChangeBrief({ ...brief, projectName: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="section-label">Mục tiêu sáng tạo</label>
              <textarea
                className="field-textarea"
                value={brief.clientGoal}
                onChange={(e) => onChangeBrief({ ...brief, clientGoal: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="section-label">Khách hàng mục tiêu</label>
              <textarea
                className="field-textarea"
                style={{ minHeight: 54 }}
                value={brief.targetAudience}
                onChange={(e) => onChangeBrief({ ...brief, targetAudience: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="section-label">Cảm xúc & Tinh thần (Tone & Mood)</label>
              <input
                className="field-input"
                value={brief.toneMood}
                onChange={(e) => onChangeBrief({ ...brief, toneMood: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="section-label">Hạng mục bàn giao</label>
              <input
                className="field-input"
                value={brief.deliverables}
                onChange={(e) => onChangeBrief({ ...brief, deliverables: e.target.value })}
              />
            </div>
          </>
        )}

        {/* STAGE 2: MOODBOARD */}
        {stage.id === 'moodboard' && (
          <>
            <div>
              <span className="section-label">Chọn hướng thẩm mỹ</span>
              <div className="mood-grid">
                {moodboard.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`mood-card ${moodboard.selectedOptionId === opt.id ? 'selected' : ''}`}
                    onClick={() =>
                      onChangeMoodboard({
                        ...moodboard,
                        selectedOptionId: opt.id,
                        palette: opt.colors,
                      })
                    }
                  >
                    <div style={{ display: 'flex', height: 42 }}>
                      {opt.colors.map((c) => (
                        <div key={c} style={{ flex: 1, background: c }} />
                      ))}
                    </div>
                    <div className="mood-card-body">
                      <div className="mood-card-title">{opt.title}</div>
                      <div className="mood-card-desc">{opt.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="section-label">Bảng màu (nhấn màu để đổi · nhấn HEX để chép)</span>
              <div className="palette-row">
                {moodboard.palette.map((hex, idx) => (
                  <div key={idx} className="swatch-chip-wrap">
                    <div className="swatch-chip" style={{ width: '100%' }}>
                      <label style={{ display: 'block', cursor: 'pointer' }} title="Nhấn để đổi màu">
                        <div className="swatch-color" style={{ background: hex }} />
                        <input
                          type="color"
                          value={hex}
                          style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
                          onChange={(e) => {
                            const next = [...moodboard.palette];
                            next[idx] = e.target.value.toUpperCase();
                            onChangeMoodboard({ ...moodboard, palette: next });
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="swatch-copy-btn"
                        onClick={() => handleCopyHex(hex)}
                        title="Sao chép mã màu HEX"
                      >
                        {copiedHex === hex ? <Check size={10} /> : <Copy size={10} />}
                        {copiedHex === hex ? 'Đã chép' : hex}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* WCAG Contrast Checker */}
            <div className="contrast-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div
                  className="contrast-preview"
                  style={{ background: contrastBg, color: contrastFg }}
                >
                  Aa
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Độ tương phản chữ / nền</div>
                  <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                    Tỷ lệ <strong>{contrastRatio.toFixed(1)}:1</strong> ({contrastFg} trên {contrastBg})
                  </div>
                </div>
              </div>
              <span className={`qa-score-pill ${contrastRatio < 4.5 ? 'warn' : ''}`}>
                {contrastLabel}
              </span>
            </div>

            {/* Upload Personal Reference Images */}
            <div>
              <span className="section-label">Ảnh tham khảo cá nhân (lưu cục bộ 0đ)</span>
              <label className="upload-zone">
                <Upload size={14} />
                Tải ảnh moodboard từ máy của bạn
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleUploadMoodRefs}
                />
              </label>
              {references.length > 0 && (
                <div className="ref-strip">
                  {references.map((ref) => (
                    <div key={ref.id} className="ref-thumb">
                      <img src={ref.dataUrl} alt={ref.name} title={ref.name} />
                      <button
                        type="button"
                        className="ref-remove"
                        title="Xóa ảnh tham khảo"
                        onClick={() =>
                          onChangeMoodboard({
                            ...moodboard,
                            references: references.filter((r) => r.id !== ref.id),
                          })
                        }
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="field-group">
              <label className="section-label">Cặp font chữ (Typography)</label>
              <input
                className="field-input"
                value={moodboard.fontPairing}
                onChange={(e) => onChangeMoodboard({ ...moodboard, fontPairing: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label className="section-label">Ghi chú định hướng nghệ thuật</label>
              <textarea
                className="field-textarea"
                value={moodboard.directionNote}
                onChange={(e) => onChangeMoodboard({ ...moodboard, directionNote: e.target.value })}
              />
            </div>
          </>
        )}

        {/* STAGE 3: COPY & LAYOUT */}
        {stage.id === 'layout' && (
          <>
            <div>
              <span className="section-label">Xem trước bố cục khung (Wireframe)</span>
              <div className="wireframe-box">
                <div className="wf-hero">
                  <div className="wf-headline">{layout.headline}</div>
                  <div className="wf-sub">{layout.subheadline}</div>
                  <span className="wf-cta">{layout.cta}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink-muted)' }}>
                  <span>{layout.compositionStyle}</span>
                  <strong>{layout.aspectRatio}</strong>
                </div>
              </div>
            </div>

            <div className="field-group">
              <label className="section-label">Tiêu đề chính (Headline)</label>
              <input
                className="field-input"
                value={layout.headline}
                onChange={(e) => onChangeLayout({ ...layout, headline: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="section-label">Thông điệp phụ</label>
              <textarea
                className="field-textarea"
                style={{ minHeight: 54 }}
                value={layout.subheadline}
                onChange={(e) => onChangeLayout({ ...layout, subheadline: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="section-label">Nút / Nhãn kêu gọi (CTA)</label>
              <input
                className="field-input"
                value={layout.cta}
                onChange={(e) => onChangeLayout({ ...layout, cta: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="section-label">Tỷ lệ khung hình</label>
              <input
                className="field-input"
                value={layout.aspectRatio}
                onChange={(e) => onChangeLayout({ ...layout, aspectRatio: e.target.value })}
              />
            </div>
          </>
        )}

        {/* STAGE 4: VISUAL AI */}
        {stage.id === 'visual' && (
          <>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span className="section-label" style={{ marginBottom: 0 }}>
                  {selectedVariant.engine}
                </span>
                <button
                  type="button"
                  className={`quick-chip ${pinMode ? 'active' : ''}`}
                  style={
                    pinMode
                      ? { background: 'var(--terracotta)', color: '#fff', borderColor: 'var(--terracotta)' }
                      : undefined
                  }
                  onClick={() => setPinMode((v) => !v)}
                >
                  <MapPin size={11} style={{ display: 'inline', marginRight: 3, verticalAlign: -1 }} />
                  {pinMode ? 'Đang bật ghim (bấm ảnh)' : 'Ghim ghi chú lên ảnh'}
                </button>
              </div>
              <div
                className={`visual-hero ${pinMode ? 'pin-mode' : ''}`}
                onClick={handleImageClick}
                title={pinMode ? 'Bấm vào vị trí cần góp ý trên ảnh' : undefined}
              >
                <img src={selectedVariant.imageUrl} alt={selectedVariant.label} />
                {pins.map((pin, idx) => (
                  <div
                    key={pin.id}
                    className="pin-dot"
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    title={pin.note}
                  >
                    {idx + 1}
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 6 }}>
                {selectedVariant.styleNote}
              </div>

              {pins.length > 0 && (
                <div className="pin-list">
                  <span className="section-label" style={{ marginBottom: 0 }}>
                    Điểm ghim góp ý ({pins.length})
                  </span>
                  {pins.map((pin, idx) => (
                    <div key={pin.id} className="pin-item">
                      <span className="pin-badge">{idx + 1}</span>
                      <input
                        className="pin-note-input"
                        value={pin.note}
                        onChange={(e) =>
                          onChangeVisual({
                            ...visual,
                            pins: pins.map((p) =>
                              p.id === pin.id ? { ...p, note: e.target.value } : p
                            ),
                          })
                        }
                      />
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 22, height: 22 }}
                        onClick={() =>
                          onChangeVisual({
                            ...visual,
                            pins: pins.filter((p) => p.id !== pin.id),
                          })
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="visual-variant-strip">
                {visual.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`variant-thumb ${v.id === visual.selectedVariantId ? 'selected' : ''}`}
                    onClick={() => onChangeVisual({ ...visual, selectedVariantId: v.id })}
                  >
                    <img src={v.imageUrl} alt={v.label} />
                    <span className="variant-label">{v.label.split(' · ')[0]}</span>
                  </button>
                ))}
              </div>

              <label className="upload-zone" style={{ marginTop: 8 }}>
                <Upload size={13} />
                Tải bản thảo của bạn lên để duyệt cùng AI
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleUploadVisualDraft}
                />
              </label>
            </div>

            <div className="field-group">
              <label className="section-label">Prompt tạo hình (Chỉnh sửa trực tiếp)</label>
              <textarea
                className="field-textarea"
                value={visual.prompt}
                onChange={(e) => onChangeVisual({ ...visual, prompt: e.target.value })}
              />
              <button
                type="button"
                className="btn btn-secondary"
                style={{ alignSelf: 'flex-start', padding: '7px 12px', fontSize: 11.5 }}
                onClick={handleRegenerateVisual}
              >
                <Sparkles size={14} />
                {regenNotice ? 'Đã tạo gợi ý biến thể mới!' : 'Đổi / Tạo lại biến thể mẫu'}
              </button>
            </div>
          </>
        )}

        {/* STAGE 5: QA ART CRITIC */}
        {stage.id === 'qa' && (
          <>
            <div className="comment-box" style={{ background: 'var(--sage-soft)', borderColor: 'rgba(93,140,104,0.35)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <strong>Đánh giá tổng quan của Taro</strong>
                <span className="qa-score-pill">{qa.overallScore}/100</span>
              </div>
              {qa.summary}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="section-label">Tiêu chí kiểm định nghệ thuật</span>
              {qa.checks.map((c) => (
                <div key={c.id} className="qa-item">
                  {c.status === 'pass' ? (
                    <CheckCircle2 size={16} color="var(--sage)" style={{ flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <AlertCircle size={16} color="var(--honey)" style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{c.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>{c.note}</div>
                  </div>
                  <span className={`qa-score-pill ${c.status === 'warn' ? 'warn' : ''}`}>{c.score}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* STAGE 6: EXPORT & HANDOFF */}
        {stage.id === 'export' && (
          <>
            <div className="comment-box" style={{ background: 'var(--rose-soft)', borderColor: 'rgba(191,100,118,0.3)' }}>
              {exportData.handoffNote}
            </div>
            <div className="export-grid">
              <span className="section-label">Gói xuất & tích hợp phần mềm (Ưu tiên bản Free 0đ)</span>
              {exportData.profiles.map((p) => (
                <label key={p.id} className="export-card" style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="export-name">{p.name}</div>
                    <div className="export-spec">
                      {p.formats} · {p.note}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={p.selected}
                    onChange={() =>
                      onChangeExport({
                        ...exportData,
                        profiles: exportData.profiles.map((item) =>
                          item.id === p.id ? { ...item, selected: !item.selected } : item
                        ),
                      })
                    }
                    style={{ width: 17, height: 17, accentColor: 'var(--terracotta)' }}
                  />
                </label>
              ))}
            </div>

            <div className="export-actions">
              <button type="button" className="btn btn-sage" onClick={onDownloadMarkdown}>
                <FileText size={15} />
                Tải Brief (.md)
              </button>
              <button type="button" className="btn btn-secondary" onClick={onDownloadPackage}>
                <Download size={15} />
                Tải Spec (.json)
              </button>
            </div>
            <button type="button" className="btn btn-secondary" onClick={handleCopyPromptClick}>
              {promptCopied ? <Check size={15} color="var(--sage)" /> : <Copy size={15} />}
              {promptCopied ? 'Đã chép Prompt cho Antigravity!' : 'Chép Prompt chạy trong Antigravity (0đ)'}
            </button>
          </>
        )}

        {/* Comment History */}
        {stage.comments.length > 0 && (
          <div className="comment-history">
            <span className="section-label">Lịch sử góp ý của bạn</span>
            {stage.comments.map((c, idx) => (
              <div key={idx} className="comment-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--ink-muted)', marginBottom: 3 }}>
                  <strong>{c.author}</strong>
                  <span>{c.time}</span>
                </div>
                {c.text}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Creative Director Approval Footer */}
      <div className="drawer-footer">
        <div className="field-group">
          <label className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
            <MessageSquarePlus size={12} /> Góp ý / Yêu cầu chỉnh sửa của bạn
          </label>
          <div className="chip-row">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                className="quick-chip"
                onClick={() => setFeedback((prev) => (prev ? `${prev}, ${chip}` : chip))}
              >
                + {chip}
              </button>
            ))}
          </div>
          <textarea
            className="field-textarea"
            style={{ minHeight: 50 }}
            placeholder="Nhập góp ý nghệ thuật hoặc bấm chip gợi ý ở trên…"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </div>
        <div className="footer-btn-row">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!canAct}
            onClick={handleRequestWithPins}
          >
            {stage.status === 'working' ? <RefreshCw size={15} /> : <RotateCcw size={15} />}
            Yêu cầu làm lại
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canAct}
            onClick={() => {
              onApprove(stage.id, feedback.trim());
              setFeedback('');
            }}
          >
            <CheckCircle2 size={15} />
            {stage.id === 'export' ? 'Chốt bản Final' : 'Duyệt & Tiếp tục'}
          </button>
        </div>
      </div>
    </aside>
  );
}
