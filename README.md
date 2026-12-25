# 🎨 Xưởng Thiết Kế AI 3D — Art Director Studio (2 Phòng Ban · Antigravity-First 0đ)

Không gian **Studio 3D Isometric** tương tác bằng **React 19 + TypeScript + Three.js (React Three Fiber)** với **đội ngũ AI Agent hoạt hình 3D dễ thương** và quy trình **6 chốt duyệt cứng (Human-in-the-Loop)** do bạn làm **Giám đốc Sáng tạo**.

Hệ thống được thiết kế theo chiến lược **Antigravity-First (0 đồng phát sinh)**: tận dụng **Antigravity (gói Google Pro sẵn có)** làm bộ não điều phối & tạo ảnh, kết hợp các công cụ phụ trợ miễn phí (**Figma Free · Canva Free · Photopea · Inkscape · OBS Studio · Google Drive**).

- **Bản chạy trực tuyến (HTTPS · 0đ):** https://nguyendinhvucbg2k3.github.io/art-director-studio/
  - Mở thẳng **Phòng Thiết Kế:** `https://nguyendinhvucbg2k3.github.io/art-director-studio/?dept=design`
  - Mở thẳng **Phòng Esports · Veloce:** `https://nguyendinhvucbg2k3.github.io/art-director-studio/?dept=esports`

---

## 🏢 Hai Phòng Ban Trong Cùng Một Xưởng 3D

Chuyển đổi trực tiếp bằng thanh **`Phòng Thiết Kế` | `Phòng Esports`** ở góc trên cùng:

### 1. Phòng Thiết Kế Đồ Họa (`Studio 01`)
Hỗ trợ 5 mảng: **Brand & Logo · Social & Poster · Bao bì & In ấn · Minh họa & Mascot 2D/3D · UI/UX App**.

| Bước | Nhân vật 3D | Vai trò |
|---|---|---|
| 1 | **Mina** | Tiếp nhận & phân tích Creative Brief |
| 2 | **Lumi** | Nghiên cứu & Moodboard (bảng màu HEX, kiểm tra tương phản WCAG AA/AAA, ảnh tham khảo) |
| 3 | **Bo** | Nội dung & bố cục khung (Wireframe preview) |
| 4 | **Piko** | Tạo hình Visual AI (chọn phương án + **ghim tọa độ chỉnh sửa trực tiếp trên ảnh**) |
| 5 | **Taro** | Phản biện & QA Nghệ thuật trước khi xuất |
| 6 | **Kiri** | Hoàn thiện & xuất file (`.md`, `.json`, Prompt Antigravity 0đ) |

### 2. Phòng Esports · Veloce (`Studio 02`)
Tích hợp trực tiếp 6 agent chuyên trách từ kho [`veloce-studio-agents`](https://github.com/nguyendinhvucbg2k3/veloce-studio-agents), hỗ trợ 3 mảng: **Liên Quân Mobile (AOV · ĐTDV/AIC) · Đấu Trường Chân Lý (TFT · 8-Player) · Social Pack & Proposal Tài Trợ**.

| Bước | Nhân vật 3D | Agent nguồn (`veloce-studio-agents`) | Vai trò |
|---|---|---|---|
| 1 | **V-Producer** | `veloce-esports-producer` | Kế hoạch giải đấu, Social Pack từ KV, Thẻ BTC 2 mặt, Proposal Xin Tài Trợ |
| 2 | **V-ArtDir** | `veloce-art-director` | Định hướng Key Visual & hệ màu sắc nét chuẩn ĐTDV/AIC (không particle nhiễu) |
| 3 | **V-OBS** | `veloce-obs-broadcast` | Kiến trúc OBS Broadcast 16:9 (`1920×1080` 60fps, **No-Cam mặc định**, Safe-Zone AOV/TFT) |
| 4 | **V-Motion** | `veloce-motion-content` | Teaser Intro, Storyboard Motion, lịch Fanpage tuần & Behance Case Study |
| 5 | **V-QA** | `veloce-system-verifier` | Kiểm định Safe-Zone Minimap/HUD, tiếng Việt UTF-8, E2E & in ấn 300 DPI |
| 6 | **V-Auto** | `veloce-adobe-automator` | Script ExtendScript `.jsx` điền Tên/IGN hàng loạt (giữ Layer Styles) & xuất gói |

---

## ✨ Tính Năng Nổi Bật

- **Hỏi – đáp & góp ý trực tiếp ngay trong Xưởng 3D:** Mỗi agent có khung **"Trao đổi trực tiếp"** với câu hỏi chuyên môn + chip trả lời nhanh + ô nhập tự do. Khi bạn trả lời, nhân vật 3D quay sang bạn, bật animation nói chuyện và tự lưu toàn bộ hỏi – đáp vào hồ sơ dự án.
- **Chốt duyệt cứng (Human-in-the-Loop):** Mọi công đoạn đều dừng chờ bạn chỉnh sửa, góp ý, bấm **Yêu cầu làm lại** (tăng version `v2`, `v3`) hoặc **Duyệt & Tiếp tục** — khi duyệt, agent sẽ đi tới bàn đồng nghiệp tiếp theo để trò chuyện bàn giao.
- **Ghim ghi chú tọa độ trên ảnh (Pin Annotation):** Bấm trực tiếp lên ảnh duyệt để thả ghim `#1`, `#2`, `#3` kèm tọa độ `(x%, y%)` và ghi chú chỉnh sửa chính xác từng vùng.
- **Gắn thẳng thư mục máy tính (`Thư mục máy`):** Đọc ảnh/tài liệu thật trên ổ cứng và ghi ngược `studio-state.json`, `creative-brief.md`, `antigravity-task.md` về đúng thư mục dự án (0đ, 100% riêng tư).
- **Quản lý nhiều dự án (`localStorage`):** Tự động lưu mọi dự án của cả 2 phòng ban ngay trên trình duyệt.
- **Tự động mở từ Skill Antigravity:** Hỗ trợ tham số URL `?dept=design|esports&track=...&project=...&stage=...` để skill `art-director-workflow` mở đúng phòng ban và dự án ngay lập tức.

---

## 💻 Hướng Dẫn Cài Đặt & Sử Dụng Trên Máy Cá Nhân (Local)

### 1. Yêu cầu môi trường
- **Node.js 20+** (khuyên dùng **Node.js 22 LTS**) và **npm**
- **Git** (nếu clone từ GitHub)
- Trình duyệt **Chrome**, **Edge** hoặc **Brave** (để dùng đầy đủ tính năng **Đọc & Ghi trực tiếp thư mục máy tính** qua `File System Access API`).

### 2. Tải mã nguồn & chạy Local
```bash
# Bước 1: Clone repository về máy
git clone https://github.com/nguyendinhvucbg2k3/art-director-studio.git
cd art-director-studio

# Bước 2: Cài đặt thư viện (chỉ cần chạy lần đầu hoặc khi cập nhật package.json)
npm install

# Bước 3: Khởi động Xưởng 3D ở chế độ Local
npm run dev
```
Sau khi chạy `npm run dev`, mở trình duyệt tại địa chỉ hiển thị trên terminal (mặc định là `http://localhost:5173`).

> **Mẹo mở thẳng phòng ban trên Local:**
> - Phòng Thiết Kế: `http://localhost:5173/?dept=design`
> - Phòng Esports: `http://localhost:5173/?dept=esports`

### 3. Build bản hoàn chỉnh (Production Preview trên Local)
Nếu bạn muốn chạy bản đã tối ưu tốc độ trên máy cá nhân:
```bash
npm run build
npm run preview
```

### 4. Cách gắn thư mục dự án trên máy tính & làm việc 2 chiều với Antigravity (0đ)

1. **Tạo hoặc chọn 1 thư mục dự án thật trên ổ cứng máy bạn** (ví dụ: `D:\Projects\Giai-Lien-Quan-2027` hoặc `D:\Projects\Brand-Botanica`).
2. Mở Xưởng 3D trên **Chrome / Edge / Brave** → bấm nút **`Thư mục máy`** ở thanh trên cùng → chọn **"Chọn thư mục máy tính (Đọc & Ghi)"** và trỏ vào thư mục dự án của bạn.
   - Nếu thư mục đã có ảnh tham khảo (`PNG`, `JPG`, `WebP`, `SVG`), bấm **`+ Mood`** (nạp vào Moodboard) hoặc **`+ Duyệt ảnh`** (mở ngay khung duyệt + thả ghim tọa độ).
   - Nếu thư mục đã từng lưu `studio-state.json`, Studio sẽ **tự khôi phục toàn bộ tiến độ, câu trả lời hỏi – đáp và ghim ảnh cũ**.
3. **Tương tác trực tiếp trong Xưởng 3D:**
   - Trả lời câu hỏi của Agent trong khung **"Trao đổi trực tiếp"**.
   - Chỉnh sửa nội dung Brief / bảng màu HEX / bố cục / thả ghim trên ảnh.
   - Bấm **`Duyệt & Tiếp tục`** hoặc **`Yêu cầu làm lại`**.
4. **Ghi kết quả trực tiếp về ổ cứng:** Mở **`Thư mục máy`** → bấm **`Lưu về thư mục`**. Studio sẽ ghi 3 tệp sạch vào đúng thư mục dự án của bạn:
   - `studio-state.json` — Trạng thái đầy đủ 6 bước & lịch sử hỏi – đáp.
   - `creative-brief.md` — Bản Brief Markdown đầy đủ (dán thẳng vào Notion / Google Docs).
   - `antigravity-task.md` — Nhiệm vụ hiện tại, câu trả lời của bạn và danh sách ghim tọa độ `(x%, y%)`.
5. **Chạy AI thực thi bằng Antigravity (0 đồng):**
   - **Cách 1 (Antigravity Desktop / IDE — khuyến nghị cho Local):** Mở đúng thư mục dự án trên máy làm workspace trong Antigravity → gọi skill **`art-director-workflow`**. AI sẽ đọc `antigravity-task.md` & `studio-state.json`, sinh ảnh/tài nguyên mới lưu ngay vào thư mục đó. Quay lại Xưởng 3D bấm **`Quét lại`** là thấy ảnh mới ngay!
   - **Cách 2 (Antigravity Web từ xa):** Đồng bộ thư mục dự án qua **Google Drive for Desktop** hoặc bấm **`Chép Prompt chạy trong Antigravity (0đ)`** ở bước cuối để dán vào chat.

### 5. Xử lý nhanh vài lỗi thường gặp khi chạy Local
- **Cổng `5173` đang bị chiếm:** Vite sẽ tự chuyển sang `5174` (xem link in ra trên terminal), hoặc chạy chỉ định cổng riêng: `npx vite --port 3000`.
- **Không bấm được nút "Chọn thư mục máy tính (Đọc & Ghi)":** Tính năng ghi file trực tiếp chỉ hoạt động trên **Chrome / Edge / Brave** ở `http://localhost` hoặc `https://`. Trên Firefox/Safari, hãy dùng nút **"Chọn thư mục dự phòng (Chỉ đọc)"** kết hợp tải `.md`/`.json`.
- **Muốn cập nhật bản mới nhất từ GitHub:** Chạy `git pull origin main && npm install`.

---

## 📁 Cấu Trúc Thư Mục Mã Nguồn

```text
art-director-studio/
├── .github/workflows/deploy-pages.yml   # Tự động build & deploy GitHub Pages
├── public/assets/                       # Bộ ảnh concept mẫu cho cả 2 phòng ban
├── src/
│   ├── components/
│   │   ├── StudioScene.tsx              # Không gian Studio 3D Isometric (R3F/Three.js)
│   │   ├── AgentCharacter.tsx           # Nhân vật 3D hoạt hình + animation + phụ kiện
│   │   ├── ReviewDrawer.tsx             # Bảng duyệt HITL + Hỏi đáp trực tiếp + Ghim ảnh
│   │   ├── LocalFolderModal.tsx         # Gắn thư mục máy tính (Đọc & Ghi 2 chiều)
│   │   ├── ProjectsModal.tsx            # Quản lý nhiều dự án (localStorage)
│   │   └── ApiSettingsModal.tsx         # Sơ đồ hạ tầng Antigravity-First (0đ)
│   ├── data/
│   │   ├── workflowData.ts              # 6 Agents Phòng Thiết Kế + 5 mảng + helpers
│   │   └── esportsData.ts               # 6 Agents Phòng Esports Veloce + 3 mảng
│   ├── utils/localFolderService.ts      # File System Access API + fallback
│   ├── types/studio.ts                  # Kiểu dữ liệu TypeScript
│   ├── App.tsx                          # Điều phối 2 phòng ban, Q&A, deep-link URL
│   └── index.css                        # Hệ thống thiết kế CSS ấm cúng
└── vite.config.ts                       # Cấu hình Vite & base path GitHub Pages
```
