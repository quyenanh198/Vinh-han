# G1 — Đo combat trên thiết bị

## Cách lấy mẫu

1. Ghi mã commit, mẫu máy, hệ điều hành, trình duyệt và cách điều khiển vào biên bản riêng. Ghi rõ máy thật hay giả lập. Không cần gửi save.
2. Trong **Cách chơi**, chọn mức hiệu ứng cố định và **Hiện tốc độ khung**. Chọn góc zoom, hướng màn hình và bản đồ trước khi đo. Đổi vùng, chất lượng, zoom hoặc kích thước cửa sổ sẽ xóa mẫu cũ.
3. Chạy thử cho tải xong tài sản. Mở **Cách chơi → Xóa mẫu đo**, trở lại trận đấu. Đo riêng Ice năm cầu và Warrior đỡ đòn. Ghi nhận khả năng thấy vòng nguy hiểm khi nhiều chiêu trùng nhau và độ trễ khi chạm.
4. Tại cuối mỗi tình huống, mở **Cách chơi → Xuất số liệu FPS** trước khi chuyển vùng. Giữ file riêng theo máy và kịch bản. Game tải JSON xuống máy, không tự gửi dữ liệu.
5. Lặp lại với cùng mức hiệu ứng và góc zoom. Tách dữ liệu khi có và không có quái đông. Không suy ra kết quả trên điện thoại thật từ trình duyệt giả lập.

## Đọc kết quả

- `frameMs` ghi khoảng thời gian giữa các lần trình duyệt gọi hàm vẽ trong lúc chơi. Có thể gồm cả thời gian chờ CPU và GPU. Đây không phải thời gian GPU riêng.
- `tickMs[i]` đo một lần cập nhật game. `liveMobs[i]` đếm toàn bộ quái chưa chết ngay sau lần cập nhật đó, kể cả ngoài màn hình. Hai mảng này cùng chỉ số. Khung hình và bước mô phỏng có tần số khác nhau, mỗi loại giữ riêng tối đa 600 mẫu gần nhất.
- `summary.frame.p95` đối chiếu mốc 20 ms trên desktop và 40 ms trên điện thoại tầm trung. Báo cả FPS, số mẫu và số khoảng dừng trên 250 ms. Mẫu ngắn không chứng minh độ ổn định dài hạn.
- `ticksWith100PlusMobs` lọc các bước có ít nhất 100 quái sống, mốc p95 là 8 ms. Khi count bằng 0, p95 bằng null nghĩa là chưa có bằng chứng. Không tính là đạt.
- Mẫu chưa đủ để kết luận nếu thiếu thông tin thiết bị, nhận xét về thao tác hoặc độ rõ cảnh báo. Đo lại nếu đổi cấu hình giữa trận.

## Độ trễ kỹ năng chủ động

Bật đo FPS, xóa mẫu rồi dùng riêng một kiểu điều khiển mỗi lượt. Thử khi chiêu đã sẵn sàng và khi bấm sớm trước lúc hết hồi chiêu ở hai lượt riêng. Ghi số lần bấm và đối chiếu với `summary.queueToCast.count`. Nếu số mẫu ít hơn, kiểm tra chiêu bị từ chối, thay thế, hết hạn hoặc tạm dừng.

- `queueToCastMs` giữ tối đa 600 lần gần nhất từ lúc lệnh vào hàng đợi đến khi game bắt đầu chiêu thành công, gồm cả thời gian chờ hồi chiêu. Không đo đòn đánh thường. Mẫu độc lập với chỉ số khung hình.
- `summary.queueToCast.p95` tính theo mili giây. Giá trị null nghĩa là chưa có mẫu. Phép đo không bao gồm thời gian trước khi game nhận lệnh, hoạt ảnh ra đòn hay độ trễ màn hình. Vẫn cần nhận xét trên máy thật.
