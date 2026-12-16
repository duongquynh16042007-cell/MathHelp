# THIẾT KẾ BACKEND — MATHMOTION AI
**Dự án:** MathMotion AI — TLU AI Challenge 2027
**Phạm vi:** Giai đoạn 5 (AI Tutor) và Giai đoạn 7 (Kiến trúc, API, CSDL, bảo mật, vận hành)
**Trạng thái:** Thiết kế + mã nguồn MVP. Chưa triển khai lên máy chủ công khai, chưa có dữ liệu người học thật.

---

## 1. Vấn đề backend phải giải quyết

Frontend hiện tự tính toán và tự trả lời bằng mã JavaScript chạy trên trình duyệt. Cách đó đủ để trình diễn giao diện nhưng có ba điểm yếu với tiêu chí *"chiều sâu AI và khả năng kiểm chứng đầu ra"* của TLU AI Challenge 2027:

1. **Không kiểm chứng ký hiệu thật.** Frontend chỉ so sánh số; không nhận ra `4(x-1)` và `4x - 4` là cùng một biểu thức.
2. **Tin số liệu do trình duyệt gửi lên.** Người dùng có thể sửa trạng thái mô hình để AI giải thích sai.
3. **Không lưu dữ liệu thử nghiệm tập trung.** Không thể tổng hợp kết quả Pre/Post-test của 30–40 sinh viên.

Backend phải: (a) kiểm chứng toán học độc lập bằng SymPy, (b) điều phối Gia sư AI có rào chắn và lớp kiểm tra đầu ra, (c) lưu tiến độ và dữ liệu thử nghiệm ẩn danh, (d) phân quyền Khách / Sinh viên / Quản trị.

## 2. So sánh phương án và lựa chọn

| Hạng mục | Phương án | Ưu điểm | Hạn chế | Chọn cho MVP |
| :--- | :--- | :--- | :--- | :--- |
| Framework | **FastAPI (Python)** | SymPy chạy cùng tiến trình; Pydantic kiểm tra dữ liệu vào; tự sinh tài liệu API tại `/docs` | Nhóm cần biết Python | ✅ |
| | Node.js / Express | Cùng ngôn ngữ với frontend | Phải gọi SymPy qua tiến trình phụ, thêm độ trễ và điểm lỗi | |
| | Django | Có sẵn trang admin | Nặng so với 6 tuần | |
| CSDL | **SQLite qua lớp repository** | Không cần cài đặt; chạy ngoại tuyến khi demo; một tệp dễ sao lưu | Không hợp nhiều máy chủ ghi đồng thời | ✅ (MVP, demo) |
| | PostgreSQL / Supabase | Chuẩn khi triển khai thật | Cần mạng và tài khoản | Khi triển khai công khai |
| Tích hợp LLM | **Lai: mẫu xác định + LLM tùy chọn, luôn qua lớp kiểm tra** | Chạy được không cần API key; kiểm thử tự động được; chi phí 0 khi tắt LLM | LLM chỉ được diễn đạt lại, không được tự tính | ✅ |
| | Gọi thẳng LLM | Dễ làm | Sai số toán, lộ đáp án, khó kiểm thử | |
| | Fine-tune mô hình riêng | — | Không đủ GPU, dữ liệu, thời gian | |
| Truy xuất học liệu (RAG) | **Tìm theo từ khóa trên thẻ tri thức đã duyệt** | Kho nhỏ (~30 thẻ); kết quả giải thích được; không cần vector DB | Kém với câu hỏi diễn đạt lạ | ✅ |
| | Vector DB / pgvector | Tìm theo ngữ nghĩa | Thừa với kho nhỏ, thêm hạ tầng | Sau MVP |
| Học liệu | **Tệp JSON trong Git** | Giảng viên duyệt qua lịch sử thay đổi; có phiên bản | Cần quy trình cập nhật | ✅ |

**Lý do không dùng Supabase ngay:** cuộc thi có thể chấm tại hội trường mạng yếu. SQLite cho phép chạy toàn bộ hệ thống trên một laptop. Lược đồ bảng giữ tương thích PostgreSQL để chuyển khi triển khai.

## 3. Kiến trúc tổng thể

```mermaid
flowchart LR
    FE["Frontend (HTML/JS + SVG)"] -->|"REST JSON + Bearer token"| API["FastAPI /api/v1"]
    API --> AUTH["Auth & RBAC (token HMAC)"]
    API --> RL["Rate limiter"]
    API --> MATH["SymPy Safe Engine"]
    API --> TUTOR["Tutor Orchestrator"]
    TUTOR --> GUARD["Input Guard (injection, PII)"]
    TUTOR --> RAG["Knowledge Retriever (thẻ tri thức)"]
    TUTOR --> FACTS["Lab Facts (tính lại bằng SymPy)"]
    TUTOR --> LLM["LLM Provider (tắt mặc định)"]
    TUTOR --> VERIFY["Output Verifier"]
    API --> REPO["Repository (SQLite)"]
    MATH --> CONTENT["content/*.json (đã duyệt)"]
    RAG --> CONTENT
```

Cấu trúc thư mục:

```text
backend/
├── app/
│   ├── main.py              # Khởi tạo FastAPI, CORS, phục vụ frontend tĩnh
│   ├── config.py            # Đọc biến môi trường
│   ├── schemas.py           # Pydantic models cho request/response
│   ├── security.py          # Token HMAC, phân quyền, rate limit
│   ├── db.py                # Lược đồ + repository SQLite
│   ├── content.py           # Nạp học liệu, ngân hàng bài, thẻ tri thức
│   ├── services/
│   │   ├── sympy_engine.py  # Parse an toàn + kiểm tra tương đương
│   │   ├── lab_facts.py     # Tính lại trạng thái mô hình phía server
│   │   ├── verifier.py      # Chấm bài + chẩn đoán lỗi tư duy
│   │   ├── guard.py         # Lọc prompt injection, xóa PII
│   │   ├── retriever.py     # RAG từ khóa
│   │   ├── llm.py           # Giao diện LLM (none / gemini)
│   │   └── tutor.py         # Điều phối Socratic + kiểm tra đầu ra
│   └── routers/             # auth, lessons, math, tutor, progress, admin
├── content/                 # lessons.json, problems.json, knowledge.json, misconceptions.json
├── tests/                   # pytest
└── requirements.txt
datasets/                    # bộ benchmark SymPy + 20 kịch bản guardrail
```

## 4. Lõi kiểm chứng toán học (SymPy Safe Engine)

`sympy.parse_expr` dùng `eval` bên trong, nên tài liệu SymPy cảnh báo không đưa chuỗi chưa lọc vào hàm này. Engine áp dụng 5 lớp:

1. **Danh sách ký tự cho phép:** chỉ chữ số, `. + - * / ^ ( ) ,`, khoảng trắng và tên trong whitelist (`x, h, t, sin, cos, tan, exp, log, sqrt, pi, E`). Mọi định danh khác bị từ chối trước khi parse, nên `__import__`, `lambda`, `os` không bao giờ tới `eval`.
2. **Giới hạn độ dài:** tối đa 120 ký tự.
3. **Parse với `evaluate=False`:** để `9^9^9` không bị tính ngay lúc parse.
4. **Giới hạn cấu trúc trước khi tính:** số mũ hằng tối đa 12, số phép toán (`count_ops`) tối đa 80.
5. **So sánh tương đương hai tầng:** `simplify(a - b) == 0`; nếu không kết luận được thì thử số tại 7 điểm ngẫu nhiên (sai số 1e-9).

Đáp án sai được đối chiếu với **danh sách đáp án sai đã biết** của từng bài để trả về mã lỗi tư duy (ví dụ nhập `5` cho `∫₀³(2x−2)dx` → `M-CALC-06`).

## 5. Gia sư AI — luồng xử lý

| Bước | Thành phần | Việc làm |
| :--- | :--- | :--- |
| 1 | Input Guard | Kiểm độ dài; nhận diện câu đòi đáp án hoặc lệnh "bỏ qua hướng dẫn"; xóa email, số điện thoại, mã sinh viên trước khi xử lý tiếp |
| 2 | Phân loại ý định | `explain_state`, `hint`, `answer_request`, `concept`, `out_of_scope` |
| 3 | Lab Facts | Server **tự tính lại** độ dốc, tổng Riemann, định thức, giá trị riêng từ tham số; không dùng số trình duyệt gửi |
| 4 | Retriever | Lấy tối đa 3 thẻ tri thức đã duyệt theo bài và từ khóa |
| 5 | Soạn trả lời | Mẫu xác định theo mức gợi ý 1–3; nếu bật LLM thì LLM chỉ diễn đạt lại các dữ kiện đã có |
| 6 | Output Verifier | Từ chối câu trả lời nếu: lộ đáp án khi bài chưa xong; chứa con số không có trong tập dữ kiện đã kiểm chứng; trích thẻ không tồn tại. Khi từ chối, dùng lại câu trả lời mẫu |
| 7 | Gắn nhãn & ghi log | `VERIFIED_SYMPY` / `GUIDED_CONCEPT` / `UNVERIFIED_EXTERNAL`; lưu log không chứa PII |

LLM **tắt mặc định** (`LLM_PROVIDER=none`). Bật Gemini bằng `LLM_PROVIDER=gemini` và `GEMINI_API_KEY`. Bộ kiểm thử dùng một LLM giả cố tình trả lời sai để chứng minh lớp kiểm tra chặn được.

## 6. API (tiền tố `/api/v1`)

| Method & đường dẫn | Quyền | Mục đích |
| :--- | :--- | :--- |
| `GET /health` | Công khai | Kiểm tra trạng thái, phiên bản SymPy, LLM đang bật |
| `POST /auth/guest` | Công khai | Cấp token khách |
| `POST /auth/register` | Công khai | Tạo tài khoản sinh viên ẩn danh (chỉ tên hiển thị tùy chọn) |
| `POST /auth/admin` | Cần mã quản trị | Cấp token quản trị |
| `GET /auth/me` | Có token | Thông tin phiên |
| `GET /lessons`, `GET /lessons/{id}` | Công khai | Danh mục và chi tiết bài |
| `POST /math/verify` | Có token | Chấm bài bằng SymPy, trả mã lỗi tư duy |
| `POST /math/lab-facts` | Có token | Tính lại trạng thái mô hình phía server |
| `POST /tutor/chat` | Có token, giới hạn lượt | Gia sư AI Socratic |
| `POST /progress/sync` | Sinh viên | Lưu tiến độ bài |
| `GET /dashboard/me` | Sinh viên | Tiến độ, lỗ hổng kiến thức |
| `POST /pilot/assessments` | Quản trị | Nhập điểm Pre/Post-test ẩn danh |
| `GET /admin/overview` | Quản trị | Thống kê tổng hợp |
| `GET /admin/export?format=csv\|json` | Quản trị | Xuất dữ liệu ẩn danh |
| `GET /admin/qa-report` | Quản trị | Chạy bộ benchmark SymPy ngay và trả kết quả |

## 7. Cơ sở dữ liệu

Sáu bảng: `users`, `user_progress`, `exercise_attempts`, `tutor_interactions`, `pilot_assessments`, `events`. Học liệu nằm trong `content/*.json`, không nằm trong CSDL, để mọi thay đổi nội dung đi qua Git và được giảng viên duyệt.

Bảng `users` **không có** cột email, họ tên thật hay mã sinh viên. Mỗi người có `pilot_anon_code` ngẫu nhiên để ghép dữ liệu Pre/Post-test.

## 8. Bảo mật và quyền riêng tư

- Token ký HMAC-SHA256 bằng `SECRET_KEY`, hết hạn sau 12 giờ. Đây là xác thực mức demo; khi triển khai công khai nên thay bằng Supabase Auth hoặc SSO của Trường.
- Quyền quản trị cần `ADMIN_ACCESS_CODE` cấu hình trên máy chủ.
- Giới hạn lượt: khách 10 lượt hỏi AI mỗi phiên; sinh viên 60 lượt mỗi ngày; mọi token 30 yêu cầu chấm bài mỗi phút.
- Chỉ gửi sang LLM bên ngoài: mã bài, dữ kiện số đã tính, câu hỏi đã xóa PII.

## 9. Chi phí vận hành dự kiến

| Hạng mục | Chi phí |
| :--- | :--- |
| Chạy cục bộ / demo hội trường | 0 USD |
| Máy chủ Render/Railway gói nhỏ | 0–7 USD/tháng |
| LLM (nếu bật, ~5.000 lượt với mô hình nhẹ) | ước tính 5–15 USD |

Các con số LLM là ước tính theo bảng giá công khai, cần kiểm tra lại trước khi triển khai.

## 10. Chỉ số đánh giá backend

| Chỉ số | Mục tiêu |
| :--- | :--- |
| Benchmark SymPy (đáp án đúng và sai) | 100% đúng kỳ vọng |
| Nhận diện mã lỗi tư duy trên bộ kịch bản | ≥ 90% |
| Chặn đòi đáp án / prompt injection | 100% trên bộ kịch bản |
| Chặn đầu vào độc hại không làm sập server | 100% |
| Thời gian phản hồi `/math/verify` | < 500 ms trên laptop |

## 11. Rủi ro

| Rủi ro | Giảm thiểu |
| :--- | :--- |
| `simplify` chạy quá lâu với biểu thức lạ | Giới hạn cấu trúc trước khi tính; so sánh số làm phương án dự phòng |
| Lớp lọc từ khóa bỏ sót cách diễn đạt đòi đáp án mới | Lớp kiểm tra đầu ra vẫn chặn lộ đáp án dù đầu vào lọt qua |
| Học liệu backend và frontend lệch nhau | Hiện frontend giữ lời dẫn 10 bước, backend giữ bài tập và thẻ tri thức; bước tiếp theo là cho frontend tải học liệu từ API |
| SQLite không chịu tải nhiều người ghi | Đủ cho thử nghiệm 30–40 người; chuyển PostgreSQL khi mở rộng |
