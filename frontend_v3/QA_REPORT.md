# Kết quả kiểm thử MathHelp v3

## Phạm vi và phương pháp

Đánh giá giao diện và hành trình học của người mới, người quay lại và giảng viên trên hai môn. Dùng dữ liệu thử trong từng phiên Chrome mới. Các nhận xét của người dùng dưới đây là kết quả mô phỏng vai trò, chưa có khảo sát người học thực tế.

- Lấy [WCAG 2.2](https://www.w3.org/TR/WCAG22/) làm mốc cho bàn phím, tiêu điểm, nhãn biểu mẫu, luồng di chuyển và kích thước trên màn hình hẹp.
- Áp dụng kiểm soát [nội dung tự chuyển động](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) và kiểm tra thêm [giảm hoạt ảnh do thao tác](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html). Tiêu chí 2.3.3 ở mức AAA được dùng như mục tiêu nâng cao.
- Kiểm tra [đăng nhập có hỗ trợ](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) và [điều hướng nhất quán](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html). Giữ trường mật khẩu chuẩn, cho phép dán, tự động điền và hiện mật khẩu.
- Các kiểm tra dưới đây không thay thế đánh giá đầy đủ WCAG, đo [Core Web Vitals](https://web.dev/articles/vitals) trên người dùng thực hoặc thử nghiệm bảo mật trước triển khai.

## Vấn đề, sửa đổi và tiêu chí kiểm lại

| Mức | Thao tác và vấn đề quan sát | Kết quả cần có và thay đổi trong v3 |
| --- | --- | --- |
| Cao | Đăng ký, đăng nhập hoặc chọn hồ sơ mẫu từ trang một môn đưa thẳng vào môn đó. Người mới không có cơ hội chọn môn. | Luôn hiện trang **Chọn môn học** trước khi vào không gian học. Cả hai thẻ là liên kết có tên môn và tiến độ. |
| Cao | Mở liên kết công cụ khi chưa đăng nhập, sau đó đổi biểu mẫu. Chuyển thẳng vào ứng dụng khiến người học không thể quyết định tiếp tục hay đổi môn. | Chỉ giữ đích nội bộ hợp lệ cho đúng môn. Nếu chọn môn kia, mở Trang chủ của môn kia. Thử URL sai và tải lại. |
| Cao | Hoàn thành bài, lưu ghi chú, đăng xuất và dùng hồ sơ khác trên cùng trình duyệt. Trạng thái cũ chỉ chia theo môn. | Tách bài gần nhất, tiến độ, điểm và ghi chú theo từng tài khoản và môn. Tách ghi chú trước đăng nhập. Đồng bộ đăng xuất giữa các thẻ. |
| Cao | Bấm nhanh nút đăng ký hoặc đổi biểu mẫu trong lúc chờ. Biểu mẫu cũ cho phép gửi lặp và có thể để lại bước đăng nhập trong lịch sử. | Khóa trong lúc gửi, xử lý lỗi và trả tiêu điểm cho trường cần sửa. Bấm Quay lại sau khi đổi biểu mẫu trở về nơi bắt đầu. |
| Vừa | Đang học muốn đổi môn phải quay lại mục xem trước trên trang công khai. Cài đặt thiếu đường trở về đúng bài. | Tên môn và menu tài khoản mở bộ chọn riêng. Nút Quay lại trong Cài đặt khôi phục đường dẫn hợp lệ của bài đang học. |
| Vừa | Đóng mở trang nhanh có thể phát sinh lỗi trình duyệt khi hiệu ứng chuyển trang không được hỗ trợ đồng nhất. Một số mô hình vẫn đặt lịch vẽ khi khuất. | Dùng hiệu ứng xuất hiện ngắn trong trang, dừng chuyển động từ thanh đầu trang, tôn trọng chế độ giảm chuyển động và ngừng vẽ khi khuất. |
| Vừa | Đăng nhập sai hoặc bỏ trống nhiều trường, thông báo không hướng tới trường đầu tiên cần sửa. | Kiểm tra lần lượt, giữ dữ liệu đã nhập và đưa tiêu điểm về trường lỗi. Thử xác nhận sai, thiếu đồng ý, mật khẩu sai và gửi lại. |
| Vừa | Tên gọi trợ lý trên thanh điều hướng dễ khiến người học kỳ vọng có dịch vụ hội thoại trực tuyến. | Nút Tra cứu bài học mở học liệu, liên kết đúng bài. Không yêu cầu khóa dịch vụ. |

## Các lượt chạy

Kết quả cuối trong Chrome chạy bằng Playwright trên localhost. Không dùng cơ chế tự chạy lại khi lỗi.

| Lượt | Khung chuẩn | Khung hẹp | Kịch bản đạt | Sự kiện click ghi nhận |
| --- | --- | --- | --- | --- |
| 1 | 1440 × 900 | 390 × 812 và 390 × 820 | 13/13 | 347 |
| 2 | 1440 × 900 | 320 × 812, 320 × 820 và đọc bài ở 390 × 844 | 13/13 | 347 |
| 3 | 1440 × 900 | 430 × 812 và 430 × 820 | 13/13 | 347 |

**Tổng 39/39 trong khoảng 3 phút**. Bộ đếm ghi 1.041 sự kiện click DOM trên trang chính của các phiên thử, bao gồm sự kiện phát sinh khi bấm nhãn điều khiển. Đây là số sự kiện, không phải số chức năng riêng biệt. Có thêm 3/3 bài kiểm thử Node.js đạt cho nội dung, đường dẫn tĩnh, tách dữ liệu và vòng đời hồ sơ. Kiểm tra riêng 150 khung hình mô phỏng của hai thẻ, tạm dừng khi khuất và khi bật giảm chuyển động.

| Kịch bản lặp | Những bước và kết quả được kiểm tra |
| --- | --- |
| 1 | Đăng nhập trống → đăng ký sai và đúng → chọn Giải tích → đổi sang Đại số → đăng xuất → Back → đăng nhập sai và đúng → chọn lại → đăng xuất. |
| 2 và 5 | Năm mục điều hướng → tạm dừng và tiếp tục → ba tab mô phỏng → hồ sơ mẫu → chọn môn → Trang chủ → Lộ trình → Từng bước → Đọc toàn bài → hoàn thành → luyện tập, gợi ý, chọn đáp án, thử lại và trộn → ba công cụ → tìm bài → các thẻ cài đặt → trở về bài → đổi môn, kiểm tra tiến độ. |
| 3 và 6 | URL sâu → đổi hai biểu mẫu → hồ sơ giảng viên → tải lại trang chọn môn → công cụ ban đầu → URL sai → hai cửa sổ → đăng xuất → chuyển môn bằng bàn phím. |
| 4 và 7 | Menu trên màn hình hẹp → Môn học → chọn thẻ → đăng nhập → kiểm tra giảm chuyển động → mở, đóng danh mục → đổi môn → đăng xuất. |
| 8 và 10 | Từ lộ trình mở lần lượt 13 bài của mỗi môn. Với mỗi bài chọn Từng bước, bấm tiến, lùi, chuyển Đọc toàn bài và bấm sang bài kế. Bài 13 phải dẫn sang Luyện tập. |
| 9 và 11 | Mô hình 3D → ghi chú trước đăng nhập → đăng ký bằng bấm đúp → cài đặt tối → quay lại chọn môn → kiểm tra ghi chú được tách khỏi tài khoản. |
| 12 và 13 | Back sau khi đổi biểu mẫu, mở công cụ cần xác thực nhưng chọn môn khác, hướng dẫn, tra cứu, ghi chú, đăng xuất và truy cập trực tiếp trang cần đăng nhập. |

Bộ kiểm thử kiểm tra thêm lỗi JavaScript và phản hồi HTTP lỗi trên trang chính của mỗi kịch bản. Mã nguồn tại [flows.spec.cjs](tests/flows.spec.cjs) và [storage.test.cjs](tests/storage.test.cjs).

## Điều kiện trước khi đưa vào sử dụng thật

Hồ sơ là dữ liệu cục bộ trong trình duyệt. Việc tách theo hồ sơ giải quyết hiển thị nhầm trong bản thử, chưa tạo cơ chế phân quyền máy chủ. Xem [OWASP về lưu trữ phía trình duyệt](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage). Cần dịch vụ xác thực, phân quyền và quản lý phiên ở máy chủ trước khi nhận dữ liệu thật. Kiểm tra thêm Safari, Firefox, thiết bị cảm ứng thật, trình đọc màn hình và hiệu năng trên mạng di động. Các lượt trên kiểm tra chức năng giao diện, chưa thẩm định lại nội dung toán của từng đáp án.
