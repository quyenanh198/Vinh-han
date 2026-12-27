# A-07 · Giữ thành

[Chân dung và vai trò](team.png) · [Bốn trạng thái](siege.png) · [Dữ liệu đội](https://github.com/quyenanh198/Vinh-han/blob/098ef72ba7a9bd5986d5dfb90e7cea3f22e31c7b/game/siege.js) · [Đợt và phước lành](https://github.com/quyenanh198/Vinh-han/blob/098ef72ba7a9bd5986d5dfb90e7cea3f22e31c7b/game/encounter.js)

ChatGPT tạo hai PNG cho Vĩnh Hàn. Bảng giao diện là mẫu duyệt, dùng chân dung mũ kín của atlas thay mặt hở trên bảng. Hình không xác nhận model hay camera trong game.

## Atlas RGBA 1983×793

Gốc trái trên, x y rộng cao theo pixel. Đo thành phần liên thông ở alpha >10%, từng hình tách biệt, vài cạnh sát nhau. Dùng khung riêng, không chia đều. Lấy tâm khung làm neo, giữ tỷ lệ. Khi đưa vào atlas runtime cần đệm biên 2 px để tránh lẫn màu, kiểm tra lại phần alpha thấp. Trộn alpha thường trên nền navy.

| Class | Chân dung | Vai trò | Hình vai trò |
|---|---|---|---|
| ice | 13 22 386 401 | Làm chậm | 71 447 282 320 |
| fire | 417 22 368 400 | Diệt bầy | 430 451 339 309 |
| archer | 785 29 403 425 | Săn quái hiếm | 826 454 341 315 |
| warrior | 1188 11 387 412 | Chặn đường | 1253 442 269 327 |
| brawler | 1576 18 395 403 | Phá thế | 1608 443 342 325 |

## Trình tự hiển thị

1. Đường tây, tây bắc và bắc dẫn về ngọn lửa. Đợt 1–2 một cổng, 3–5 hai, từ 6 ba. Cổng đóng có thanh chắn. Khi dự báo ghi số đợt, tên tuyến, đếm ngược và dấu ! trên tuyến nguy hiểm theo dữ liệu. Ví dụ đợt 10 trùm đi từ bắc. Không tô cả đường đỏ như vùng gây sát thương.
2. Khi đông quái, ghim máu lửa, tuyến bị đánh và biểu tượng nguy hiểm ở mép bản đồ nhỏ. Dọc dùng một dòng dự báo, mở chi tiết khi chạm. Ngang đặt bảng nâng cạnh bản đồ. Tách trạng thái đồng đội gục khỏi trạng thái chưa đủ vàng. Tên chiến thuật đi cạnh biểu tượng vai trò.
3. Nâng chiến binh 2 → 3 tốn 115 vàng, tăng tầm kéo. Bậc 6 giảm 30% sát thương nhận, bậc 8 tối đa. Khi thiếu vàng hiển thị số còn thiếu. Sửa lửa là thao tác riêng. Dữ liệu giá lấy từ game.
4. Sau đợt 5, 10 và 15, ưu tiên lựa chọn nếu game mở bảng. Ba thẻ cùng trọng lượng, mỗi thẻ có tên, lợi ích và bậc. Ví dụ Vách Than, Thuế Quái, Đường Lầy. Không cố định ba lựa chọn. Dọc xếp ba hàng, ngang ba cột. Không để người chơi gọi sớm trong lúc chọn.
5. Qua 20 hiển thị “Đã giữ được thành” và tách lựa chọn chơi tiếp khỏi kết quả. Khi thua, thay dòng viết tắt bằng “Đường tây bắc gây 60% sát thương lên lửa”. Đây là tỷ lệ sát thương, không phải tỷ lệ quái lọt. Ẩn kết luận nếu tổng bằng 0. Hiện số lần đồng đội gục bên dưới.

Đã xem thu nhỏ trên sáng và tối. 24 px dùng biểu tượng vai trò, 48 px ưu tiên chân dung. Cần Claude kiểm tra đợt 2/3, 5/6, 10, 15 và 20, tràn cả ba đường và kết quả khi không lọt quái. Chưa thử máy thật.
