# 🎨 Xưởng Thiết Kế AI 3D — Art Director Studio (Antigravity-First · 0đ)

Không gian **Studio thiết kế đồ họa 3D Isometric** tương tác bằng **React + Three.js (React Three Fiber)** với **6 nhân vật AI Agent hoạt hình 3D dễ thương** và quy trình **6 chốt duyệt cứng (Human-in-the-Loop)** do bạn làm **Giám đốc Sáng tạo**.

Được tối ưu để vận hành **0 đồng phát sinh** lấy **Antigravity (gói Google Pro sẵn có)** làm nền tảng trung tâm, kết hợp các công cụ phụ trợ miễn phí (**Figma Free · Canva Free · Photopea · Inkscape · Google Drive**).

---

## ✨ Tính năng nổi bật

- **Không gian 3D Isometric ấm cúng:** Ánh sáng studio ban ngày dịu nhẹ, bảng Moodboard, kệ sách, đèn thả trần, cây xanh, 6 bàn làm việc riêng và Bàn Duyệt Trung Tâm.
- **6 nhân vật Agent 3D dễ thương tương tác tự nhiên:**
  1. **Mina** — Tiếp nhận & Phân tích Creative Brief
  2. **Lumi** — Nghiên cứu & Moodboard (bảng màu HEX + kiểm tra tương phản WCAG AA/AAA)
  3. **Bo** — Nội dung & Bố cục khung (Wireframe preview)
  4. **Piko** — Tạo hình Visual AI (chọn phương án + **ghim tọa độ chỉnh sửa trực tiếp trên ảnh**)
  5. **Taro** — Phản biện & QA Nghệ thuật (chấm điểm trước khi chốt)
  6. **Kiri** — Hoàn thiện & Xuất file (Markdown Brief `.md`, Spec `.json`, Prompt chạy Antigravity 0đ)
- **Đầy đủ 5 mảng thiết kế đồ họa:** Brand & Logo · Social & Poster · Bao bì & In ấn · Minh họa & Mascot 2D/3D · UI/UX App.
- **Gắn thẳng thư mục máy tính (`Thư mục máy`):** Dùng `File System Access API` để đọc ảnh/tài liệu trên ổ cứng, tự khôi phục `studio-state.json`, và ghi trực tiếp `studio-state.json`, `creative-brief.md`, `antigravity-task.md` về đúng thư mục dự án trên máy bạn.
- **Quản lý nhiều dự án (`localStorage`):** Tự động lưu mọi thay đổi 100% cục bộ trên trình duyệt.

---

## 🚀 Cài đặt & Chạy trên máy cá nhân

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy chế độ phát triển
npm run dev

# 3. Đóng gói bản tĩnh (thư mục dist/) để host miễn phí trên GitHub Pages / Cloudflare Pages / Netlify
npm run build
```

---

## 🤖 Kết hợp với Skill `art-director-workflow` trong Antigravity

1. Mở thư mục dự án trên máy bằng nút **`Thư mục máy`** trong Studio 3D và bấm **`Lưu về thư mục`** để ghi `studio-state.json`, `creative-brief.md` và `antigravity-task.md`.
2. Mở cùng thư mục đó trong **Antigravity Desktop/IDE** (hoặc đồng bộ qua **Google Drive for Desktop**) rồi gọi skill `art-director-workflow`.
3. AI sẽ đọc đúng trạng thái + tọa độ ghim chỉnh sửa trên ảnh, thực hiện công đoạn hiện tại, lưu kết quả vào lại thư mục và **dừng chờ bạn duyệt**.
