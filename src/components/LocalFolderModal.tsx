import { useRef, useState, type ChangeEvent } from 'react';
import {
  FileCode2,
  FileImage,
  FileText,
  FolderCheck,
  FolderInput,
  FolderSync,
  HardDrive,
  ImagePlus,
  Layers,
  Save,
  Unlink,
  X,
} from 'lucide-react';
import {
  formatFileSize,
  supportsFileSystemAccess,
  type AttachedFolderSession,
  type LocalFolderFile,
} from '../utils/localFolderService';

interface LocalFolderModalProps {
  session: AttachedFolderSession | null;
  lastSavedAt: string | null;
  isSyncing: boolean;
  onClose: () => void;
  onAttachFolder: () => Promise<void>;
  onFallbackFolderSelected: (files: FileList) => Promise<void>;
  onRescanFolder: () => Promise<void>;
  onSaveToFolder: () => Promise<void>;
  onDisconnect: () => void;
  onSendImageToMoodboard: (file: LocalFolderFile) => void;
  onSendImageToVisual: (file: LocalFolderFile) => void;
  onImportAllImagesToMoodboard: () => void;
}

export function LocalFolderModal({
  session,
  lastSavedAt,
  isSyncing,
  onClose,
  onAttachFolder,
  onFallbackFolderSelected,
  onRescanFolder,
  onSaveToFolder,
  onDisconnect,
  onSendImageToMoodboard,
  onSendImageToVisual,
  onImportAllImagesToMoodboard,
}: LocalFolderModalProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement>(null);

  const fsSupported = supportsFileSystemAccess();

  const handleAttachClick = async () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      await onAttachFolder();
      setNoticeMsg('Đã gắn thư mục thành công! Bạn có thể nạp ảnh và ghi trực tiếp file về máy.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể mở hộp thoại chọn thư mục. Hãy thử nút chọn thư mục dự phòng bên dưới.'
      );
    }
  };

  const handleFallbackChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      await onFallbackFolderSelected(files);
      setNoticeMsg('Đã đọc danh sách file từ thư mục (chế độ chỉ đọc trên trình duyệt này).');
    } catch {
      setErrorMsg('Không thể đọc danh sách file trong thư mục đã chọn.');
    }
    e.target.value = '';
  };

  const handleSaveClick = async () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      await onSaveToFolder();
      setNoticeMsg('Đã ghi studio-state.json, creative-brief.md và antigravity-task.md trực tiếp vào thư mục máy tính!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ghi file về thư mục thất bại.');
    }
  };

  const handleRescanClick = async () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      await onRescanFolder();
      setNoticeMsg('Đã quét lại thư mục và cập nhật danh sách file mới nhất.');
    } catch {
      setErrorMsg('Không thể quét lại thư mục. Hãy cấp lại quyền hoặc gắn lại thư mục.');
    }
  };

  const imageFiles = session?.files.filter((f) => f.kind === 'image') ?? [];
  const docFiles = session?.files.filter((f) => f.kind === 'doc') ?? [];
  const designFiles = session?.files.filter((f) => f.kind === 'design') ?? [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card-wide"
        role="dialog"
        aria-modal="true"
        aria-label="Gắn thư mục dự án từ máy tính"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="drawer-avatar"
              style={{ background: session ? 'var(--sage)' : 'var(--terracotta)' }}
            >
              {session ? <FolderCheck size={18} /> : <HardDrive size={18} />}
            </div>
            <div>
              <div className="drawer-title">Gắn Thư Mục Dự Án Máy Tính (0đ)</div>
              <div className="drawer-subtitle">
                {session
                  ? `Đang gắn: ${session.folderName} · ${session.mode === 'fs-access' ? 'Đọc & Ghi trực tiếp' : 'Chế độ đọc (dự phòng)'}`
                  : 'Đọc ảnh, tài liệu từ ổ cứng và ghi kết quả trực tiếp về máy bạn'}
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} title="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {!session ? (
            <>
              <div
                className="comment-box"
                style={{
                  background: 'var(--sage-soft)',
                  borderColor: 'rgba(93,140,104,0.35)',
                }}
              >
                <strong>Kết nối 2 chiều 100% trên máy bạn:</strong> Chọn trực tiếp thư mục dự án đang làm trên ổ cứng.
                Studio sẽ tự đọc ảnh (<code>PNG/JPG/WebP/SVG</code>), khôi phục tiến độ nếu có sẵn{' '}
                <code>studio-state.json</code>, và ghi ngược <code>creative-brief.md</code> +{' '}
                <code>antigravity-task.md</code> về đúng thư mục đó để Antigravity Desktop hoặc Google Drive đồng bộ.
              </div>

              <div className="folder-picker-grid">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!fsSupported || isSyncing}
                  onClick={handleAttachClick}
                >
                  <FolderInput size={16} />
                  {fsSupported
                    ? 'Chọn thư mục máy tính (Đọc & Ghi)'
                    : 'Trình duyệt chưa hỗ trợ ghi trực tiếp'}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isSyncing}
                  onClick={() => fallbackInputRef.current?.click()}
                >
                  <HardDrive size={15} />
                  Chọn thư mục dự phòng (Chỉ đọc)
                </button>
                <input
                  ref={fallbackInputRef}
                  type="file"
                  multiple
                  webkitdirectory=""
                  style={{ display: 'none' }}
                  onChange={handleFallbackChange}
                />
              </div>

              <div className="provider-row">
                <div>
                  <div className="provider-role">Mẹo đồng bộ với AI Antigravity (0 đồng)</div>
                  <div className="provider-desc">
                    Mở cùng thư mục này trong <strong>Antigravity Desktop/IDE</strong> hoặc đồng bộ qua{' '}
                    <strong>Google Drive for Desktop</strong>, rồi gọi skill <code>art-director-workflow</code>. AI sẽ đọc
                    file <code>antigravity-task.md</code> vừa lưu và xuất ảnh mới thẳng vào thư mục này.
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Connected Folder Summary & Action Bar */}
              <div className="folder-banner">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    📁 {session.folderName}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
                    {imageFiles.length} ảnh · {docFiles.length} tài liệu · {designFiles.length} file thiết kế gốc
                    {lastSavedAt ? ` · Lưu lần cuối ${lastSavedAt}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {session.mode === 'fs-access' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sage"
                        style={{ padding: '7px 11px', fontSize: 11.5 }}
                        disabled={isSyncing}
                        onClick={handleSaveClick}
                      >
                        <Save size={13} /> Lưu về thư mục
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '7px 10px', fontSize: 11.5 }}
                        disabled={isSyncing}
                        onClick={handleRescanClick}
                      >
                        <FolderSync size={13} /> Quét lại
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 10px', fontSize: 11.5 }}
                    onClick={onDisconnect}
                  >
                    <Unlink size={13} /> Ngắt
                  </button>
                </div>
              </div>

              {/* Quick Bulk Import Images */}
              {imageFiles.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span className="section-label" style={{ marginBottom: 0 }}>
                    Ảnh trong thư mục ({imageFiles.length})
                  </span>
                  <button
                    type="button"
                    className="quick-chip"
                    onClick={() => {
                      onImportAllImagesToMoodboard();
                      setNoticeMsg(`Đã nạp nhanh ảnh từ "${session.folderName}" vào Moodboard của Lumi!`);
                    }}
                  >
                    <ImagePlus size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: -1 }} />
                    Nạp tất cả vào Moodboard
                  </button>
                </div>
              )}

              {/* File List */}
              <div className="folder-file-list">
                {session.files.length === 0 && (
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', padding: '12px 4px' }}>
                    Thư mục hiện chưa có file nào. Bấm <strong>Lưu về thư mục</strong> để khởi tạo bộ hồ sơ dự án ngay!
                  </div>
                )}
                {session.files.map((file) => (
                  <div key={file.relativePath} className="folder-file-row">
                    {file.previewUrl ? (
                      <img src={file.previewUrl} alt={file.name} className="folder-file-thumb" />
                    ) : (
                      <div className="folder-file-icon">
                        {file.kind === 'image' ? (
                          <FileImage size={15} />
                        ) : file.kind === 'design' ? (
                          <Layers size={15} />
                        ) : file.kind === 'doc' ? (
                          <FileCode2 size={15} />
                        ) : (
                          <FileText size={15} />
                        )}
                      </div>
                    )}

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="folder-file-name" title={file.relativePath}>
                        {file.relativePath}
                      </div>
                      <div className="folder-file-meta">
                        {formatFileSize(file.size)}
                        {file.kind === 'design' && ' · File nguồn (mở bằng Photopea / Figma / Inkscape)'}
                      </div>
                    </div>

                    {file.kind === 'image' && file.previewUrl && (
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="quick-chip"
                          title="Đưa vào Moodboard của Lumi"
                          onClick={() => {
                            onSendImageToMoodboard(file);
                            setNoticeMsg(`Đã đưa "${file.name}" vào Moodboard (Lumi).`);
                          }}
                        >
                          + Mood
                        </button>
                        <button
                          type="button"
                          className="quick-chip"
                          title="Đưa vào khung duyệt Visual của Piko"
                          onClick={() => {
                            onSendImageToVisual(file);
                            setNoticeMsg(`Đã đưa "${file.name}" vào Tạo hình AI (Piko) để duyệt & ghim!`);
                          }}
                        >
                          + Duyệt ảnh
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {noticeMsg && (
            <div className="comment-box" style={{ background: 'var(--sage-soft)', borderColor: 'rgba(93,140,104,0.35)' }}>
              {noticeMsg}
            </div>
          )}
          {errorMsg && (
            <div className="comment-box" style={{ background: 'var(--terracotta-soft)', borderColor: 'rgba(217,119,87,0.4)' }}>
              {errorMsg}
            </div>
          )}
        </div>

        <div className="drawer-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Quay lại không gian 3D
          </button>
        </div>
      </div>
    </div>
  );
}
