# SAFE KIDS AI V3

Node 24.x. Chạy npm ci rồi npm run dev. Vercel dùng npm run build:vercel, Framework Other, tắt Override của Output Directory. Ứng dụng không yêu cầu mật khẩu. Chỉ phát hành sau khi trường thẩm định. Hai biến UPSTASH_REDIS_REST_URL và UPSTASH_REDIS_REST_TOKEN chỉ đặt ở máy chủ để bật thống kê.

## Sử dụng


- Khoa học lớp 5 có sáu chủ đề. Mở một bài, đọc sơ đồ, nghe nội dung, chọn Hỏi Bảo, làm ba câu luyện tập và đánh dấu hoàn thành. Mục hỏi đáp bổ trợ có tiến độ riêng.
- Tuổi dậy thì và Kỹ năng tự bảo vệ có bài chọn lọc. Cuộn xuống phần 100 tình huống để chọn một trong mười nhóm. Không yêu cầu kể chuyện thật. Có thể dừng bất cứ lúc nào.
- Kiểm tra có lượt nhanh 5 câu và 39 lựa chọn đề theo chương trình. Chọn thẻ theo thứ tự với dạng ghép hoặc sắp xếp. Chọn lại để bỏ. Chấm từng câu rồi xem lại câu sai. Điền khuyết dùng thẻ từ. Điểm tính theo tỉ lệ câu đúng, mỗi câu có cùng trọng số.
- Tiến độ lưu trên trình duyệt. Máy dùng chung gộp kết quả của mọi người. Xóa dữ liệu sau buổi học ở Tiến độ hoặc Quyền riêng tư. Không dùng các con số này để đánh giá cá nhân.
- Trợ lý kết hợp quy tắc an toàn, BM25 cho hỏi đáp cũ, xếp hạng theo từ và cụm từ cho bài mới, mô hình hồi quy cục bộ trong Worker. Thử “Bài 25”, “mach dien la gi”, “em bi danhh”. Bảo có thể hiểu sai câu phủ định, tiếng lóng và lời kể gián tiếp. Không dựa vào màu xanh để kết luận an toàn. Nếu đang nguy hiểm hãy tìm người lớn an toàn ngay. Trang SOS chỉ mở chức năng gọi khi bấm.
- Giọng nói yêu cầu gói tiếng Việt cục bộ. Dùng bàn phím nếu thiết bị không hỗ trợ. Không có dịch vụ giọng nói đám mây thay thế.
- Góc giáo viên cho phép tìm câu, đánh dấu câu cần sửa trong phiên, tải mã và xuất CSV tổng hợp của thiết bị. Rà soát ngoại tuyến theo từng mã, ghi người duyệt, ngày và phiên bản trong hồ sơ của trường. Không thể tự phê duyệt bằng giao diện học sinh.

## Nội dung và nguồn

Giữ thứ tự, tên bài và các mốc tham chiếu trong data/curriculum.json. Chưa kiểm tra lại trang với sách gốc. data/extension.json chứa câu mở đầu, bốn cặp kiến thức, nhận định sai, nhiệm vụ và sơ đồ. data/application.json chứa giải thích cùng câu vận dụng. Mỗi hàng tương ứng số bài tính từ 1. data/cases.json chứa các nhóm tình huống và cách xử lý. src/bank.ts ghép thành câu hỏi, xuất đáp án, phân mức, tạo đề. Bản nháp cũ trong data/books.json và data/ai-curriculum-review.json cần thẩm định riêng. Không tự đổi trạng thái.

Nguồn mở rộng cho người thẩm định gồm [Healthier Together về tuổi dậy thì](https://www.healthiertogether.nhs.uk/young-person/puberty) và [Tổng đài 111](https://tongdai111.vn/). Giáo viên và nhân viên y tế cần kiểm tra ngôn ngữ, nội dung sức khỏe và hướng dẫn trợ giúp trước khi sử dụng.

