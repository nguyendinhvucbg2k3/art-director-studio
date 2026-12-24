import { useState } from 'react';
import { Copy, FolderOpen, Plus, Trash2, X } from 'lucide-react';
import { STAGE_TITLES, TRACK_TEMPLATES } from '../data/workflowData';
import type { DesignTrackId, SavedProject } from '../types/studio';

interface ProjectsModalProps {
  projects: SavedProject[];
  currentProjectId: string;
  onClose: () => void;
  onSwitchProject: (projectId: string) => void;
  onCreateProject: (trackId: DesignTrackId, name: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
}

export function ProjectsModal({
  projects,
  currentProjectId,
  onClose,
  onSwitchProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
}: ProjectsModalProps) {
  const [newTrack, setNewTrack] = useState<DesignTrackId>('brand');
  const [newName, setNewName] = useState('');

  const handleCreate = () => {
    const trimmed = newName.trim() || TRACK_TEMPLATES[newTrack].brief.projectName;
    onCreateProject(newTrack, trimmed);
    setNewName('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Quản lý dự án Studio"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="drawer-avatar" style={{ background: 'var(--ink)' }}>
              <FolderOpen size={18} />
            </div>
            <div>
              <div className="drawer-title">Quản lý Dự án Studio</div>
              <div className="drawer-subtitle">
                Tự động lưu trên trình duyệt (localStorage · 0 đồng)
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} title="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {/* Create New Project */}
          <div
            className="comment-box"
            style={{ background: '#fff', borderColor: 'var(--border-strong)', display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <span className="section-label" style={{ marginBottom: 0 }}>Tạo dự án mới</span>
            <input
              className="field-input"
              placeholder="Tên dự án (ví dụ: Bao bì Trà Oolong 2027)..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                className="field-input"
                style={{ flex: 1 }}
                value={newTrack}
                onChange={(e) => setNewTrack(e.target.value as DesignTrackId)}
              >
                {Object.values(TRACK_TEMPLATES).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-primary" style={{ padding: '8px 14px' }} onClick={handleCreate}>
                <Plus size={15} /> Tạo
              </button>
            </div>
          </div>

          {/* Saved Project List */}
          <div>
            <span className="section-label">Dự án đã lưu ({projects.length})</span>
            <div className="project-list">
              {projects.map((p) => {
                const approvedCount = p.stages.filter((s) => s.status === 'approved').length;
                const isActive = p.id === currentProjectId;
                return (
                  <div key={p.id} className={`project-item ${isActive ? 'active' : ''}`}>
                    <button
                      type="button"
                      className="project-meta-btn"
                      onClick={() => {
                        onSwitchProject(p.id);
                        onClose();
                      }}
                    >
                      <div className="project-name">{p.name}</div>
                      <div className="project-sub">
                        {TRACK_TEMPLATES[p.trackId].shortLabel} · Bước {STAGE_TITLES[p.activeStageId]} · Đã duyệt {approvedCount}/6 · {p.updatedAt}
                      </div>
                    </button>
                    <div className="project-item-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Nhân bản dự án"
                        onClick={() => onDuplicateProject(p.id)}
                      >
                        <Copy size={14} />
                      </button>
                      {projects.length > 1 && (
                        <button
                          type="button"
                          className="icon-btn"
                          title="Xóa dự án"
                          onClick={() => onDeleteProject(p.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
