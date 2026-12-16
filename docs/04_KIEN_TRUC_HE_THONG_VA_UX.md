# THIẾT KẾ LẠI GIAO DIỆN UX/UI & KIẾN TRÚC HỆ THỐNG (v2.0)
**Dự án:** MathMotion AI — TLU AI Challenge 2027  
**Cập nhật 16/12/2026:** Tái thiết kế toàn diện giao diện kết hợp 4 nguồn tham khảo đã khảo sát trực tiếp: **`dilum.dev/vi`**, **Algo Lab (`byte-sized-algorithms.vercel.app`)**, **Designed to Scale** và **SportCoach**.

---

## 1. HỆ THỐNG THIẾT KẾ MỚI: "ARCHITECTURAL LAB WORKBENCH"

### A. Bảng màu hai chế độ Sáng / Tối (Lấy cảm hứng từ `dilum.dev/vi` & Algo Lab)
| Token | Chế độ Sáng (Architectural Light — Mặc định) | Chế độ Tối (Dark Drafting Table — `data-theme="dark"`) | Vai trò thị giác |
| :--- | :--- | :--- | :--- |
| `--bg` / `--bg-deep` | `#e4e8ec` → `#d5dce2` | `#121519` → `#0b0d10` | Nền lưới kỹ thuật `48px × 48px` có điểm sáng ấm tinh tế |
| `--surface` / `--surface-strong` | `rgba(255,255,255,0.72)` / `rgba(255,255,255,0.94)` | `rgba(36,41,47,0.72)` / `rgba(42,48,55,0.92)` | Bề mặt kính mờ (`backdrop-filter: blur(18px)`) + viền sáng top-highlight `1px` |
| `--canvas-paper` | `#f7f4ee` (giấy bản vẽ ấm) | `#16181c` (bàn vẽ tối mờ) | Khung sân khấu SVG toán học tương phản cao |
| `--code-bg` | `#1e2127` *(giữ nền tối ngay cả ở Light Mode)* | `#0f1115` | Khung công thức đại số & dấu vết kiểm chứng SymPy cực sắc nét |
| `--ink` / `--text` / `--muted` | `#13171b` / `#4f5860` / `#77828b` | `#eff2f5` / `#a6afb7` / `#78828b` | Phân cấp chữ rõ ràng, tương phản đạt chuẩn WCAG AA |
| `--accent` (Cam quang học) | `#f7770f` (nút orb `#ffa65c → #f7770f`) | `#ff8a2b` | Điểm nhấn trạng thái đang hoạt động, beacon dot, cát tuyến/vector ảnh |
| `--teal` / `--blue` / `--violet` | `#19876e` / `#3b6de0` / `#7353d9` | `#2cc59f` / `#6493ff` / `#a488ff` | Mã màu nhất quán cho từng đối tượng toán học (không dùng màu là tín hiệu duy nhất) |

### B. Typography & Chi tiết chế tác ("Physical Instrument Craft")
- **Phông chữ:** `Be Vietnam Pro` / `Inter` (hỗ trợ đầy đủ dấu tiếng Việt, tiêu đề tracking chặt `-0.03em`) kết hợp `JetBrains Mono` / `DM Mono` cho nhãn kỹ thuật (`// MÔ HÌNH ĐỘNG`, `STEP 04 / 10`), chỉ mục vuông lõm (`01`..`04`), số liệu thời gian thực và công thức toán học.
- **Tactile Surfaces:** Mọi thẻ chính dùng viền trên sáng `inset 0 1px 0` + viền ngoài mảnh + đổ bóng mềm; nút hành động chính có **biểu tượng mũi tên tròn hiệu ứng 3D cam** (`radial-gradient`) dịch chuyển `+2px` khi hover.
- **Không hoạt họa trang trí:** Mọi chuyển động trong Hero Sandbox và 04 Phòng thí nghiệm đều phản ánh phương trình toán học xác định (đồng thời tôn trọng `prefers-reduced-motion`).

### C. Bố cục 3-Pane Workbench cho Phòng thí nghiệm Toán (`/labs/[slug]`)
1. **Thanh trên cùng (Floating Frosted Header):** Logo `MathMotion AI`, thanh điều hướng 5 mục dạng viên thuốc lõm có chấm cam báo hiệu mục đang mở, bộ chọn vai trò RBAC (`Khách` / `Sinh viên TLU` / `Quản trị`), và nút chuyển đổi **Sáng / Tối** (`☀ / ☾`).
2. **Cột trái thu gọn được (TLU Course Sidebar — `256px`):** Hiển thị cây học phần chính thức (*Giải tích 1 · MATH111* và *Toán 3 / ĐSTT · 13 Tiết*), tiến độ `hoàn thành/tổng`, trạng thái từng Lab và bộ lọc nhanh; trên màn hình hẹp tự chuyển thành **ngăn kéo trượt (slide-over drawer)**.
3. **Vùng trung tâm (Interactive Visual Stage):**
   - Thẻ tiêu đề Lab + dải nút **Preset chuẩn TLU** + khung **SVG tương tác 60fps** có chấm nổi/thẻ thông số định vị trực tiếp.
   - Bộ điều khiển tham số + thanh phát `Play / Pause / Replay` + tốc độ `0.5×–2×` + phím tắt (`Space`, `R`, `←`, `→`).
   - **Thanh 10 bước đánh số ngang (Step Rail)** ngay dưới sân khấu (theo Algo Lab) giúp thấy rõ tiến trình hiện tại.
   - **Khung Biểu thức & Kiểm chứng SymPy nền tối** hiển thị đồng bộ phương trình và trạng thái `✓ Đã kiểm chứng xác định`.
4. **Cột phải (Inspector & AI Tutor Dock — `380–420px`):**
   - Chuyển nhanh giữa 2 Tab: **Hướng dẫn & Bài tập** (câu hỏi khám phá, cổng dự đoán, bài tập kiểm chứng, hộp cảnh báo lỗi tư duy) và **AI Math Tutor Socratic** (3 cấp gợi ý, hộp xem `Lab-State JSON` trực tiếp cho Giám khảo, nhãn xác minh, nút áp dụng ngược ví dụ lên đồ thị).
   - **Thẻ Chỉ số Định lượng (Live Quantitative Metrics Card):** Các hàng thông số với ô giá trị mono lõm (`sunken mono chips`) cập nhật tức thời theo thao tác.
5. **Mobile (< 860px):** Thanh điều hướng đỉnh tự rút gọn và chuyển thành **Floating Frosted Bottom Dock** cố định dưới đáy màn hình (giống `dilum.dev/vi`) để thao tác một tay dễ dàng, đảm bảo không bao giờ bị tràn hay cắt nút.

---

## 2. KIẾN TRÚC KỸ THUẬT FULL-STACK & PHÂN QUYỀN RBAC
- **Frontend:** Kiến trúc mô-đun (`index.html`, `css/styles.css`, `js/mathEngine.js`, `js/curriculumData.js`, `js/labRenderers.js`, `js/tutorEngine.js`, `js/app.js`) — chạy được ngay bằng trình duyệt hoặc máy chủ tĩnh và sẵn sàng gọi REST API `/api/v1/*` của Backend.
- **Backend & CSDL:** Chi tiết xem tại [06_THIET_KE_BACKEND.md](06_THIET_KE_BACKEND.md) (Python FastAPI + SymPy Safe Engine 5 lớp + SQLite/PostgreSQL 6 bảng + AI Orchestrator có Output Verifier + bộ test `pytest`).
- **Phân quyền 3 vai trò:** `Khách` (dùng thử trọn bộ 4 Lab, 10 lượt AI/phiên, lưu cục bộ), `Sinh viên TLU` (đồng bộ tiến độ, biểu đồ thành thạo, chẩn đoán 18 mã lỗi tư duy), `Quản trị / Giảng viên` (quản trị Admin Lite, kiểm duyệt học liệu & QA, xuất CSV/JSON ẩn danh không PII).
