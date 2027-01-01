# Master prompt cho Claude Code • Thêm môn Xác suất thống kê vào MathHelp1

Bạn là kỹ sư phụ trách ứng dụng học toán, đồng thời là người biên soạn bài giảng xác suất thống kê bậc đại học. Hãy trực tiếp đọc, sửa và chạy thử dự án. Mục tiêu là để một sinh viên có thể chọn môn **Xác suất thống kê**, học một khái niệm qua mô phỏng, tự giải bài tập, xem lời giải và quay lại đúng môn, đúng bài sau khi tải lại trang. Môn **Đại số tuyến tính** phải tiếp tục hoạt động với dữ liệu và liên kết cũ.

## 1. Phạm vi và cách làm việc

- Thư mục được phép sửa là `C:\Users\Admin\OneDrive\Desktop\code\THIETKEAI\MathHelp1`. Nếu tôi đã mở đúng thư mục trong Claude Code, dùng thư mục làm việc hiện tại. Xác nhận bằng `server.cjs`, `js/data-lessons.js` và `tests/tutor.test.cjs`. Tránh nhầm với `MathHelpDQ`, `MathHelptiqi` hoặc thư mục cha. README có nhắc một đường dẫn GitHub khác, không tự chuyển nhánh hay sao chép sang đường dẫn đó.
- Chỉ làm và kiểm thử local. Giữ nguyên các thay đổi có sẵn. Không commit, push, tạo PR, deploy, sửa cấu hình Git toàn máy hoặc gửi dữ liệu ra dịch vụ ngoài. Không mở, in, sao chép hay sửa `.env.local`. Dùng mock cho Gemini. Dùng hồ sơ thử với dữ liệu giả.
- Đọc `README.md`, `MASTER_PROMPT_CAI_DAT.md` để hiểu tính năng trước đây, 5 trang HTML, CSS, JavaScript, server và test hiện có. Đối chiếu với code đang chạy. Ghi nhận hiện trạng và chạy test nền trước khi sửa. Đưa ra kế hoạch ngắn rồi triển khai luôn. Không dừng ở bản phân tích hoặc mockup.
- Giữ HTML, CSS, JavaScript thuần, Node.js và cách chạy tĩnh hiện có. Không chuyển framework, thêm bước build, dựng backend mới hoặc buộc người học đăng nhập dịch vụ AI. Ưu tiên module nhỏ, hàm tính toán độc lập với DOM, dùng lại thành phần của website. Chỉ thay đổi các tệp có liên quan.

## 2. Những điểm phải kiểm tra trong mã hiện tại

| Khu vực | Việc cần xử lý |
|---|---|
| `index.html` và `js/landing.js` | Trang giới thiệu, CTA và khu trải nghiệm đang dành riêng cho Đại số. Thêm cách chọn môn và bản xem trước phù hợp từng môn. |
| `app.html` và `js/app.js` | Kiểm tra thứ tự tải script, `LESSONS`, `QUIZZES`, `CORE_IDS`, `COURSE_CHAPTERS`, `FORMULA_SNIPPETS`, `openFolders`, `renderSidebar`, `renderOverview`, `renderLessonDetail`, `paintPracticeView`, `renderSearchHits` và `routeApp`. Nhiều mã bài và số lượng đang được viết cố định. |
| `js/ui-fx.js` và `js/auth.js` | `studyTarget` kiểm tra danh sách đường dẫn hợp lệ. `pageURL`, `scriptURL`, `loginURL` và `next` phục vụ điều hướng, đăng nhập và bản xem tĩnh. Cập nhật đồng bộ cả đường dẫn trong hướng dẫn học. |
| `js/storage.js` | Dữ liệu cũ nằm trong `mathhelp_demo_state_v1`. `safeRead` dựng lại từng trường. `getSummary` đang đếm trên toàn bộ bản ghi và hàm nhập đang giới hạn mã bài 1–13. Kiểm tra cả `lastLessonId`, `focusChapters`, đặt lại tiến độ, xuất và nhập dữ liệu. |
| `js/data-lessons.js`, `js/data-quizzes.js` và `js/math-render.js` | Giữ nguyên hai bộ dữ liệu Đại số. Tận dụng cấu trúc bài, câu hỏi, hàm dựng công thức và cách chấm đã có. |
| `js/lesson-lab.js`, `js/models-3d.js` và `js/math-engine.js` | `MathLab.mount` đang dựa vào mã bài Đại số. Viết mô phỏng xác suất riêng, tránh để bài trùng số gọi nhầm mô hình ma trận. |
| `js/tutor.js`, `js/ai-practice.js`, `server.cjs` | Gia sư, tạo đề, chấm lời giải và ánh xạ công cụ đang mặc định môn Đại số. Kiểm tra cả biến lấy dữ liệu lúc script vừa tải, đường dẫn khai báo trong server và phần tải học liệu khi mở trợ lý từ trang khác. |

## 3. Trải nghiệm người học cần đạt

1. **Trang giới thiệu.** Giữ thương hiệu MathHelp, nền giấy sáng, chữ đậm màu than và màu nhấn san hô trong `css/tokens.css`. Đặt hai lựa chọn môn dễ nhận biết ngay vùng đầu trang. Khi đổi môn, cập nhật tiêu đề, giới thiệu, số bài, số bài tập, công cụ, nút bắt đầu và phần minh họa. Với Xác suất thống kê, cho thử kéo xác suất thành công hoặc số lần thử và quan sát biểu đồ nhị thức. Người chưa đăng nhập dùng được phần xem thử.
2. **Vào học.** Nút bắt đầu đi đúng môn. Nếu chưa có phiên, giữ đích qua đăng nhập, đăng ký và hồ sơ mẫu Sinh viên/Giảng viên. Trong không gian học có bộ đổi môn luôn tìm được trên máy tính và điện thoại. Hiển thị rõ môn đang học tại trang chủ, lộ trình, tìm kiếm, bài học, luyện tập, công cụ và trợ lý.
3. **Tiếp tục học.** Mỗi môn có bài gần nhất, tiến độ đọc và số câu đã giải riêng. Đổi môn rồi quay lại phải vào được bài đang học. Chọn bài khác môn qua liên kết trực tiếp phải ưu tiên URL. Tải lại, Quay lại và Tiến tới của trình duyệt phải giữ đúng ngữ cảnh.
4. **Bài học.** Giữ hai chế độ Từng bước và Đọc toàn bài. Đưa sinh viên từ tình huống thực tế đến dự đoán, thao tác, công thức, ví dụ có lời giải rồi tự kiểm tra. Hiển thị giả thiết, ý nghĩa ký hiệu, cách chọn phương pháp và lỗi dễ mắc. Liên kết từ bài sang công cụ phải mở đúng bộ tham số ví dụ và có đường quay lại bài.
5. **Luyện tập.** Lọc theo bài hoặc chương, trộn đáp án, gợi ý, thử lại và xem lời giải. Tìm kiếm hỗ trợ tiếng Việt có dấu và không dấu, ví dụ `xac suat co dieu kien`, `Bayes`, `ky vong`, `khoang tin cay`. Hiển thị kết quả thuộc môn đang chọn. Xóa bộ lọc, câu hỏi tạm, kết quả công cụ và lịch sử chat không còn phù hợp khi đổi môn.

**Tình huống nghiệm thu xuyên suốt.** Sinh viên đã học Bài 9 Đại số và giải đúng `q9-1`. Họ chọn Xác suất thống kê, mở bài Bayes, thay đổi tỷ lệ sản phẩm lỗi, giải một câu rồi tải lại. Trang vẫn ở đúng bài Bayes và ghi nhận câu vừa giải. Đổi về Đại số vẫn thấy Bài 9, kết quả `q9-1` và mô hình phép chiếu. Không có điểm hoặc công thức nào lẫn giữa hai môn.

## 4. Thiết kế dữ liệu và điều hướng

- Tạo một danh mục môn học chung, ví dụ `MathHelpCourses`, với hai khóa ổn định `dstt` và `xstk`. Cấu hình mỗi môn chứa tên, chương, bài học, câu hỏi, bài trọng tâm, công thức, công cụ và hàm gắn mô phỏng. Sinh các con số hiển thị từ dữ liệu. Thay các giả định 13 bài, 16 câu và nhóm 9/10/11/13 tại nơi dùng chung bằng tra cứu theo môn. Giữ các số này tại đúng dữ liệu Đại số.
- Giữ `window.MATHHELP_LESSONS` và `window.MATHHELP_QUIZZES` tương thích với Đại số. Có thể tách thêm `js/course-registry.js`, `js/xstk-lessons.js`, `js/xstk-quizzes.js`, `js/xstk-engine.js`, `js/xstk-lab.js` và CSS riêng nếu cần. Chốt tên sau khi đọc code. Server chỉ quét tệp trực tiếp trong `js/`, `css/` và `assets/images/` với một số phần mở rộng. Kiểm tra tất cả tệp mới tải thành công, giữ danh sách cho phép hẹp. Tránh tải cả bộ giáo trình chỉ để mở trang đăng nhập.
- Giữ các hash cũ cho Đại số, gồm `#/home`, `#/roadmap`, `#/lesson/9`, `#/practice?lesson=9` và `#/tools/projection`, `#/tools/svd`, `#/tools/symmetric` cùng preset cũ. Dùng tiền tố riêng cho môn mới, ví dụ `#/xstk/home`, `#/xstk/roadmap`, `#/xstk/lesson/3`, `#/xstk/practice?lesson=3` và `#/xstk/tools/bayes?preset=loi_san_pham`. Tập trung việc tạo, đọc và kiểm tra URL ở cùng một nơi. Kiểm tra mã bài và công cụ thực sự tồn tại trong môn. Chỉ chấp nhận đích nội bộ hợp lệ, có trạng thái phù hợp cho đường dẫn sai. Không bỏ kiểm tra `next`.
- Khóa bài có thể là số trong từng môn, nhưng mọi tra cứu phải đi kèm mã môn. Đặt ID câu mới dạng `xstk-q03-01`. Khi chuyển môn phải đặt lại cả `activeLessonRef` và chỉ số bước, kể cả khi chuyển từ bài 3 sang bài 3. Không giữ mảng bài cũ trong closure sau khi đổi môn.
- Thiết kế tiến độ theo môn, ví dụ `progressByCourse[courseId]` gồm `lastLessonId`, `lessonStatus` và `quizResults`. Chuyển ba trường cũ vào `dstt` đúng một lần, khởi tạo `xstk` trống. Bảo toàn tài khoản, phiên, cài đặt, ảnh, vai trò, mục tiêu và góp ý. Giữ nguyên phạm vi lưu dữ liệu hiện hữu của bản demo, không tự gán dữ liệu cũ cho một chủ tài khoản khi thiếu bằng chứng. Tránh ghi đè khi lỗi đọc/ghi hoặc đầy bộ nhớ. Thử chuyển đổi hai lần và tải lại để chứng minh không nhân đôi hay mất tiến độ.
- Cập nhật đồng bộ đọc, ghi, tổng kết, tiếp tục học, đặt lại, nhập và xuất. Chỉ tính ID có trong bộ hiện hành, mỗi câu đúng chỉ cộng một lần. Tệp sao lưu cũ chỉ tác động môn Đại số. Tệp mới có phiên bản và tách môn rõ ràng, không xuất mật khẩu hay khóa bí mật. Không cần khôi phục các mục giao diện cài đặt đã được dự án chủ động gỡ.

## 5. Học liệu Xác suất thống kê

Ưu tiên đề cương, PDF và bài giảng tôi cung cấp cho đúng môn. Nếu chưa có, dùng lộ trình nhập môn đại học đề xuất dưới đây để triển khai bản chạy được. Ghi rõ “Học liệu tự biên soạn, chờ đối chiếu đề cương”. Không bịa nguồn, số trang, slide hoặc tên trường. Không lấy tài liệu Giải tích làm đề cương. Nếu có giáo trình thật, giữ thứ tự và ký hiệu của tài liệu, ghi nguồn theo tệp và trang đã kiểm tra, lập bảng đối chiếu với bản đề xuất và cập nhật tổng số bài, câu hỏi và test tương ứng.

| Chương | Bài | Nội dung và hoạt động |
|---|---|---|
| 1. Xác suất | 1. Phép đếm và không gian mẫu | Phân biệt thứ tự, hoàn lại, chỉnh hợp, tổ hợp. Liệt kê kết quả của hai xúc xắc và đếm trường hợp thuận lợi. |
| 1 | 2. Biến cố và xác suất có điều kiện | Hợp, giao, biến cố đối, quy tắc cộng và nhân, độc lập và xung khắc. Thay đổi điều kiện trên bảng hai chiều. |
| 1 | 3. Xác suất toàn phần và Bayes | Đọc cây xác suất, đổi chiều điều kiện, quan sát tác động của tỷ lệ nền trong kiểm tra chất lượng sản phẩm. |
| 2. Biến ngẫu nhiên | 4. Phân phối và các đặc trưng | Rời rạc, liên tục, hàm khối xác suất, mật độ, hàm phân phối tích lũy, kỳ vọng và phương sai. So sánh hai phân phối cùng kỳ vọng. |
| 2 | 5. Bernoulli, nhị thức và Poisson | Điều kiện chọn mô hình. Đổi số phép thử, xác suất hoặc cường độ và quan sát xác suất điểm, xác suất tích lũy. |
| 2 | 6. Phân phối đều, mũ và chuẩn | Tham số, xác suất theo khoảng, chuẩn hóa Z. Kéo hai mốc để tô diện tích dưới đường mật độ chuẩn. |
| 3. Dữ liệu và lấy mẫu | 7. Thống kê mô tả | Bảng tần số, trung bình, trung vị, tứ phân vị, phương sai và độ lệch chuẩn. Thêm ngoại lệ để so sánh trung bình và trung vị. |
| 3 | 8. Phân phối mẫu và định lý giới hạn trung tâm | Tổng thể, mẫu, sai số chuẩn, luật số lớn. So sánh phân phối gốc với phân phối của nhiều trung bình mẫu. |
| 3 | 9. Ước lượng và khoảng tin cậy | Ước lượng điểm, khoảng cho trung bình và tỷ lệ. So sánh độ rộng khi thay đổi cỡ mẫu và mức tin cậy. |
| 4. Suy luận và mối liên hệ | 10. Kiểm định giả thuyết | H₀, H₁, mức ý nghĩa, p-value, kiểm định một và hai phía, sai lầm loại I và II. Đọc vùng bác bỏ. |
| 4 | 11. So sánh hai nhóm | Nhận biết mẫu độc lập và ghép cặp. Ví dụ tính khoảng hoặc kiểm định cho chênh lệch, ghi rõ giả thiết và cách chọn phương pháp. |
| 4 | 12. Tương quan và hồi quy tuyến tính đơn | Vẽ điểm, đường khớp, phần dư, r và R². Phân biệt tương quan với quan hệ nhân quả. Liên hệ bình phương tối thiểu của Đại số bằng liên kết ghi rõ đổi môn. |

Mỗi bài có mục tiêu đo được, tóm tắt, từ khóa, kiến thức cần trước, lý thuyết, công thức kèm điều kiện áp dụng, ít nhất một ví dụ giải từng bước có kết luận bằng lời, một hoạt động tương tác, lỗi hay gặp và một câu tự kiểm tra có giải thích. Có thể dùng lại cùng mô phỏng với preset và câu hỏi quan sát khác nhau. Chọn biểu đồ, bảng, cây hoặc hình minh họa giúp hiểu đúng khái niệm. Không gắn mô hình 3D Đại số làm hình trang trí cho môn mới.

Dùng hợp đồng dữ liệu bài đang chạy, gồm `id`, `code`, `title`, `shortTitle`, `isCore`, `group`, `sourceNote`, `summary`, `keywords`, `objectives`, `sections`, `examples`, `mistakes`, `quickCheck` và `relatedTools`. Mỗi ví dụ có `statementHTML` và `stepsHTML`. Dùng `MathRender` cho công thức và phân số. Không hiển thị mã LaTeX thô. Nội dung do người dùng hoặc AI cung cấp phải được hiển thị an toàn.

Với lộ trình đề xuất, tạo **12 câu tự kiểm tra và 36 câu luyện tập cố định**. Mỗi bài có hai câu `mcq` và một câu `numeric`, ba mức độ từ nhận biết đến vận dụng. Mỗi câu trắc nghiệm có bốn phương án khác nhau với duy nhất một đáp án đúng. Câu số ghi rõ đơn vị, yêu cầu làm tròn, `answer` và `tolerance`. Mỗi câu có `hint` và `solutionHTML`. Chấp nhận dạng số thập phân dùng dấu chấm hoặc phẩy và phân số hợp lệ, từ chối mẫu bằng 0. Quy định rõ cách nhập tỷ lệ và phần trăm. Không dùng AI để thay thế ngân hàng câu hỏi cố định.

## 6. Bốn công cụ thực hành

Mỗi công cụ phải có bộ dữ liệu mẫu, nút tính, đặt lại, giải thích công thức và từng bước thay số, đồ thị có nhãn, bảng số thay thế và liên kết về bài liên quan. Dữ liệu nhập sai phải có thông báo đặt đúng trường. Xóa hoặc đánh dấu kết quả cũ khi thay đầu vào. Không gửi dữ liệu thô cho AI theo mặc định.

1. **Cây xác suất và Bayes** (`bayes`). Nhập P(A), P(B|A), P(B|Aᶜ). Vẽ các nhánh, tính xác suất chung, P(B) và P(A|B). Từ chối giá trị ngoài [0,1]. Nếu P(B) bằng 0, giải thích vì sao xác suất có điều kiện không xác định.
2. **Khám phá phân phối** (`distributions`). Hỗ trợ nhị thức, Poisson và chuẩn. Chọn xác suất điểm, đuôi hoặc khoảng theo loại biến. Tô đúng cột hoặc diện tích. Cho phép so sánh lý thuyết với mô phỏng, điều chỉnh cỡ mẫu, chạy lại và dừng. Với biến liên tục giải thích P(X=x)=0. Phân biệt P(X≥k) với P(X>k). Kiểm tra n nguyên, p hợp lệ, λ theo mô hình và σ>0.
3. **Phân tích dữ liệu** (`descriptive`). Cho dán một cột hoặc cặp (x,y). Quy định rõ định dạng, ví dụ xuống dòng ngăn quan sát và tab ngăn cột để số thập phân tiếng Việt không bị tách nhầm. Tính đặc trưng mẫu, hiển thị histogram, boxplot hoặc biểu đồ phân tán. Ghi rõ quy ước tứ phân vị và mẫu số n so với n−1. Báo trường hợp ít dữ liệu, dãy hằng hoặc không thể tính tương quan. Hồi quy có hệ số chặn phải hiển thị phương trình và phần dư.
4. **Ước lượng và kiểm định** (`inference`). Hỗ trợ khoảng tin cậy trung bình một mẫu khi biết σ hoặc dùng t khi chưa biết σ, khoảng tỷ lệ và kiểm định trung bình một mẫu. Nêu điều kiện, cách chọn z/t, bậc tự do, phía kiểm định, mức α, thống kê kiểm định, p-value và kết luận. Với tỷ lệ ưu tiên khoảng Wilson, nêu rõ phương pháp. Không diễn giải p-value thành xác suất H₀ đúng. Khi p-value lớn hơn α, kết luận “chưa đủ bằng chứng bác bỏ H₀”.

Tách phần tính chính xác khỏi mô phỏng. Không làm tròn số trung gian, không dùng giai thừa trực tiếp khi dễ tràn, xử lý đuôi phân phối và tham số biên. Chọn phạm vi hỗ trợ phù hợp và hiển thị giới hạn. Nếu dùng thư viện thống kê, chọn bản kiểm chứng được, khóa phiên bản và giấy phép, bảo đảm hoạt động tĩnh. Nếu tự viết hàm số, đối chiếu với mốc độc lập và ghi sai số. Chạy mô phỏng theo lô, cho phép tái lập bằng seed trong test. Hủy timer, animation, observer và sự kiện khi chuyển trang.

### Bài mẫu bắt buộc kiểm tra từ đầu đến cuối

Dùng lô 10.000 sản phẩm, tỷ lệ lỗi 1%, máy phát hiện 99% sản phẩm lỗi và báo lỗi nhầm trên 5% sản phẩm tốt. Trước khi hiện lời giải, hỏi “Máy vừa báo lỗi. Khả năng sản phẩm thật sự lỗi là bao nhiêu?”. Cho người học dự đoán rồi lần lượt mở bốn nhánh. Có 99 sản phẩm lỗi bị phát hiện và 495 sản phẩm tốt bị báo nhầm. Kết quả là 99/594 = 1/6 ≈ 16,67%. Khi tăng tỷ lệ lỗi lên 10%, giữ hai thông số còn lại, kết quả phải thành 990/1.440 = 68,75%. Yêu cầu người học giải thích sự khác biệt giữa P(báo lỗi | lỗi) và P(lỗi | báo lỗi). Dùng cùng preset trong bài, công cụ và bài kiểm thử.

## 7. Trợ lý AI và bản xem tĩnh

- Cập nhật `studyContext` trong `js/tutor.js`, danh sách bài và hàm tạo ngữ cảnh trong `js/ai-practice.js`, cùng chỉ dẫn và kiểm tra dữ liệu ở `server.cjs`. Bốn luồng cần hoạt động đúng môn gồm hỏi đáp, giải thích khi sai, chấm lời giải và tạo câu hỏi. Không để trợ lý Xác suất thống kê tự quay về Bài 9 Đại số hoặc luôn yêu cầu kiểm tra kích thước ma trận.
- Giữ `/api/tutor` với các chế độ `chat`, `grade`, `quiz`. Nếu thêm `courseId`, server chỉ nhận khóa môn đã biết và dùng chỉ dẫn tương ứng từ bảng cấu hình phía server. Request cũ thiếu khóa môn vẫn dùng Đại số. Kiểm tra giới hạn ngữ cảnh 3.200 ký tự. Không nhúng chỉ dẫn tùy ý từ trình duyệt vào phần chỉ dẫn hệ thống.
- Chỉ gửi theo hành động chủ động của người học. Không gửi hồ sơ, ảnh đại diện, lịch sử tiến độ, danh sách tài khoản hoặc toàn bộ dữ liệu nhập vào công cụ. Giữ cơ chế ảnh bài giải do người học chọn. Câu AI sinh không cộng vào tiến độ. Khi không có khóa, gặp lỗi hoặc xem website tĩnh, vẫn tra cứu được ý chính, ví dụ, lỗi hay gặp và gợi ý đúng môn.
- Kiểm tra từ cả trang học và trang cài đặt. Đổi môn giữa lúc AI đang phản hồi phải hủy yêu cầu cũ hoặc bỏ qua kết quả cũ. Không làm lẫn lịch sử chat hay nạp nhầm bài có cùng ID.

## 8. Điện thoại, iPad và khả năng tiếp cận

- Giữ giao diện sáng, tối, theo hệ thống, màu nhấn, cỡ chữ và giảm chuyển động. Tôn trọng lựa chọn trợ năng. Dùng nhãn tiếng Việt ngắn, điều hướng bàn phím, trạng thái focus rõ và thông báo lỗi đọc được. Biểu đồ có trục, đơn vị, chú thích và bảng thay thế. Không chỉ dựa vào màu để phân biệt các nhóm.
- Điện thoại ưu tiên một cột. Bộ đổi môn dễ thấy, không lấn nút tìm kiếm hoặc tài khoản. iPad dọc ưu tiên vùng đọc và mô phỏng đủ rộng. iPad ngang và desktop có thể đặt bảng điều khiển cạnh biểu đồ. Kiểm tra màn hình hẹp khi chia đôi cửa sổ và khi mở bàn phím ảo.
- Dùng viewport theo chiều rộng thiết bị, không khóa phóng to. Nút chính có vùng chạm khoảng 44×44 px trở lên. Ô nhập đủ lớn. Chỉ cho cuộn ngang cục bộ ở bảng hoặc công thức thực sự dài. Đổi hướng phải vẽ lại biểu đồ đúng tỷ lệ, giữ đầu vào và bước đang học. Không để canvas chặn thao tác cuộn dọc toàn trang.
- Kiểm tra tối thiểu 320×568, 390×844, 768×1024, 820×1180, các hướng xoay tương ứng và 1366×768. Đo chiều rộng tài liệu so với khung đã đặt và kiểm tra nút có bị lớp khác che. Không che lỗi bằng `overflow-x: hidden` trên toàn trang.

## 9. Kiểm thử, trình tự triển khai và bàn giao

**Bước 1.** Chạy `node --version` và `node --test tests/tutor.test.cjs`. Theo README cần Node.js 22.9 trở lên. Mở bản tĩnh và bản local bằng `node server.cjs` ở `http://localhost:8781/` nếu cổng trống. Không gửi yêu cầu thật tới Gemini. Ghi lại các luồng cũ và dữ liệu mẫu để kiểm thử hồi quy.

**Bước 2.** Hoàn thành trước một luồng chạy xuyên suốt từ chọn môn → đăng nhập → bài Bayes → mô phỏng → luyện tập → lưu tiến độ → đổi về Đại số. Kiểm tra ngay bằng trình duyệt và kiểm thử dữ liệu cũ. Sau đó triển khai đủ các bài, công cụ, AI và giao diện còn lại mà không cần chờ tôi nhắc tiếp.

**Bước 3.** Viết kiểm thử bằng `node:test` cho danh mục, chuyển đổi dữ liệu, phân tích URL, chấm câu và động cơ tính toán. Mở rộng mock trong `tests/tutor.test.cjs`. Kiểm tra ít nhất các mốc sau bằng giá trị kỳ vọng độc lập với hàm đang kiểm thử.

| Ca kiểm thử | Kết quả cần đạt |
|---|---|
| Bayes theo bài mẫu, sau đó đặt cả hai xác suất báo lỗi bằng 0 | 1/6, 0,6875 và trạng thái không xác định khi mẫu số bằng 0 |
| X ~ Binomial(10, 0,5) | P(X=5) = 0,24609375. P(X≥1) = 0,9990234375. Kiểm tra thêm p=0 và p=1. |
| X ~ Poisson(2) | P(X=0) ≈ 0,1353352832 |
| Z chuẩn tắc | P(Z≤0) = 0,5. P(−1,96≤Z≤1,96) ≈ 0,95000421 |
| Dãy 2, 4, 4, 4, 5, 5, 7, 9 | Trung bình 5, trung vị 4,5, phương sai tổng thể 4, phương sai mẫu 32/7 |
| x = [1, 2, 3], y = [3, 5, 7] | Đường hồi quy ŷ = 1 + 2x, r = 1, R² = 1 |
| Khoảng tin cậy t hai phía 95%, n=10, trung bình 10, s=2 | Bậc tự do 9, hai cận xấp xỉ 8,56929 và 11,43071 |
| Kiểm định hai phía với thống kê t=0, df=9 và α=0,05 | p-value = 1, chưa đủ bằng chứng bác bỏ H₀ |
| Dữ liệu rỗng, số không hữu hạn, phân số mẫu 0, σ=0, mẫu chỉ một giá trị, hai cột dài khác nhau | Báo lỗi có ích cho từng phép tính không hợp lệ. Các kết quả khác vẫn hợp lệ nếu có đủ dữ liệu. |

Kiểm thử không được phụ thuộc kết quả ngẫu nhiên của một lần mô phỏng. Nêu sai số chấp nhận cho phép tính xấp xỉ. Tự động kiểm tra đủ bài theo đề cương, ID duy nhất trong phạm vi tương ứng, liên kết đúng môn, câu trắc nghiệm đúng một đáp án, đáp án số hữu hạn, có giải thích và số đếm đúng.

**Bước 4.** Chạy kiểm thử trình duyệt với dữ liệu giả. Dùng Playwright nếu có, ghi rõ phần nào chỉ kiểm tra thủ công. Thử cả hai môn, hai vai trò mẫu, chế độ sáng/tối, cỡ chữ lớn, thao tác cảm ứng và bàn phím. Thử URL trực tiếp khi chưa đăng nhập, đăng xuất ở tab khác, điều hướng qua lại, đổi môn liên tục, tải lại, lưu và nhập dữ liệu cũ, lỗi lưu và không có AI. Mở lại đủ 13 bài, 13 câu tự kiểm tra, 16 bài luyện tập và ba công cụ Đại số. Kiểm tra lỗi console, tệp 404 và canvas còn chạy sau khi rời trang. Sửa lỗi và chạy lại.

**Bước 5.** Cập nhật README bằng tiếng Việt với cách chạy, đường dẫn mẫu, nguồn học liệu và lệnh test. Bàn giao danh sách tệp theo chức năng, bảng số bài/câu/công cụ thực tế của từng môn, cách bảo toàn tiến độ cũ, ảnh màn hình điện thoại và iPad nếu chụp được, kết quả test kèm lệnh, phần chưa xác minh và nội dung cần giảng viên đối chiếu. Không tuyên bố đã thử trên máy thật nếu chỉ dùng mô phỏng. Nếu bị giới hạn thời lượng, lưu tiến độ chính xác vào `PROGRESS_XSTK.md`, ghi phần đã chạy được và bước cụ thể tiếp theo. Không ghi hoàn thành khi mới có khung giao diện, dữ liệu giả giữ chỗ hoặc nút chưa có chức năng.
