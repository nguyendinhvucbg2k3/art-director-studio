import { X, ShieldCheck } from 'lucide-react';
import { INITIAL_PROVIDER_LIST } from '../data/workflowData';

interface ApiSettingsModalProps {
  onClose: () => void;
}

export function ApiSettingsModal({ onClose }: ApiSettingsModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Kiến trúc Hạ tầng Antigravity-First 0 đồng"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <div className="drawer-title">Kiến trúc Hạ tầng · Antigravity-First (0đ)</div>
            <div className="drawer-subtitle">
              Tối ưu tối đa gói Google Pro sẵn có — không tốn phí API lẻ
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} title="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <div
            className="comment-box"
            style={{
              background: 'var(--sage-soft)',
              borderColor: 'rgba(93,140,104,0.35)',
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
            }}
          >
            <ShieldCheck size={18} color="var(--sage)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Chiến lược 0 đồng phát sinh:</strong> Antigravity (trên gói Google Pro bạn đã mua) đảm nhiệm vai trò
              điều phối, tư duy sáng tạo, viết copy, kiểm duyệt QA và tạo ảnh minh họa/mockup. Các công cụ ngoài chỉ
              dùng bản <strong>Free / Mã nguồn mở</strong> để hậu kỳ và bàn giao file.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {INITIAL_PROVIDER_LIST.map((item) => (
              <div key={item.role} className="provider-row">
                <div>
                  <div className="provider-role">{item.role}</div>
                  <div className="provider-desc">
                    <strong>{item.provider}</strong> — {item.desc}
                  </div>
                </div>
                <span
                  className="status-tag approved"
                  style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="drawer-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Đã hiểu, quay lại Studio
          </button>
        </div>
      </div>
    </div>
  );
}
