# G1 — Kiểm tra kỹ năng trong điều kiện cố định

Chạy `node tools/combat-drill.mjs` với Node 24. Lệnh `node --test tests/combat-drill.test.mjs` kiểm tra tương quan sát thương, phản công và lượng máu mất khi đổi thời điểm dựng khiên.

Mỗi kịch bản kéo dài 30 giây ở 60 bước/giây, dùng ba seed 17, 42, 91. Nhân vật cấp 1 không trang bị, mở trực tiếp một kỹ năng cấp 1 để cô lập cơ chế. Bia đứng yên cách 1,5 đơn vị, nhận sát thương vô hạn. Bài thử chủ động gây 10 sát thương vật lý từ phía trước ở giây 2, 12 và 22. Cột mất máu cộng thiệt hại ngay khi trúng từng đòn, trước hồi phục.

| Cách đánh | DPS thấp nhất – cao nhất | Tổng mất máu | Kích hoạt mỗi lượt |
|---|---:|---:|---|
| Ice đánh thường | 12,462 – 12,557 | 30 | 0 lần phá băng |
| Ice dùng Nova khi đủ 5 dấu | 18,445 – 18,548 | 30 | 9 lần phá băng |
| Warrior đánh thường | 16,967 – 17,852 | 22,381 | 0 lần phản công |
| Warrior bấm trước 500 ms | 16,587 – 17,453 | 8,952 | 3 lần đỡ thường |
| Warrior bấm trước 250 ms | 17,608 – 18,518 | 0 | 3 lần đỡ chuẩn và phản công |
| Warrior bấm trước 50 ms | 16,967 – 17,852 | 22,381 | Khiên chưa kịp bật |

Thời gian bấm tính từ lúc yêu cầu dùng kỹ năng. Cửa sổ đỡ chuẩn 150 ms bắt đầu khi khiên kích hoạt sau động tác chuẩn bị. Bài thử gọi trực tiếp hàm dùng kỹ năng, bỏ qua độ trễ cảm ứng, khung hình và thao tác người chơi.

Kết quả cho thấy canh nhịp có tác dụng trong bài thử. Chưa đủ dữ liệu để chỉnh hệ số sát thương. Cần đối chiếu thao tác thật, tốc độ khung hình, độ rõ của năm cầu băng và cảnh báo boss trên thiết bị. Chưa nghiệm thu G1.
