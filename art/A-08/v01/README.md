# A-08 · Hướng dẫn và kiểm tra sau ghép

[Atlas hướng dẫn](coach.png) do ChatGPT tạo cho Vĩnh Hàn. PNG RGBA 1774×887. Khung tính từ trái trên theo x y rộng cao, trục y xuống. Đã đo alpha >10%, gồm cả hai dấu chân và nét rời trên mũi tên. Giữ tỷ lệ, neo tâm, trộn alpha thường, chừa 2 px biên khi đóng gói. So với [các bước hướng dẫn](https://github.com/quyenanh198/Vinh-han/blob/098ef72ba7a9bd5986d5dfb90e7cea3f22e31c7b/game/panels.js) của nhánh 098ef72. Chỉ dùng gợi ý cho bước tương ứng có trong bản dựng.

| Bước | Khung | Lời nhắc đề xuất |
|---|---|---|
| move | 44 24 370 414 | Di chuyển ra khỏi trại. |
| map | 444 41 430 368 | Mở bản đồ và chọn vùng. |
| fight | 913 32 391 392 | Hạ 5 quái. |
| dodge | 1346 50 409 368 | Rời vòng đỏ trước khi đòn chạm đất. |
| skill | 30 456 380 417 | Mở kỹ năng và xem ngọc hỗ trợ. |
| sig | 455 478 420 352 | Theo dõi cầu băng. |
| wear | 891 466 430 404 | Chọn một món trong túi để trang bị. |
| boss | 1335 456 428 417 | Hạ Kẻ Đào Mộ ở Nghĩa Địa Sương. |

Ba cầu là ví dụ riêng của Băng. Đổi sang [biểu tượng đúng lớp](../../A-04/v01/README.md) và lời nhắc theo tài nguyên. Tránh mô tả mốc qua bước né là bằng chứng né thành công. Chỉ hiện một lời nhắc mỗi lần, ngoài tâm và ngoài nút chạm. Cho xem lại nội dung dài trong bảng.

## Chữ và giảm chuyển động

Nền đặc #101B30. Tỷ lệ tương phản theo độ chói sRGB tính trên màu phẳng. Chữ #FFF4DC 15,74:1, băng #8DEAFF 12,56:1, chọn #FFE29A 13,59:1, khóa #8997AA 5,79:1, nguy hiểm #FF6050 5,76:1. Chưa đo trên nền game trong suốt. Dùng chữ không chân hỗ trợ tiếng Việt, tiêu đề 20/28 đậm, nội dung 16/22, số 16/22 cùng độ rộng. Thử “Đường tây bắc”, “Ngọc Xuyên Thấu”, “−123 456” ở 150%. Xuống dòng trước khi thu chữ.

| Cảnh | Bình thường | Low và giảm chuyển động |
|---|---|---|
| Đòn sắp tới | Vòng thu sát ranh | Ranh cố định, vạch hướng vào trong, số đếm theo thời gian thật |
| Đỡ chuẩn | Ánh vàng ngắn | Khiên sao và viền kép, không chớp |
| Thiếu tài nguyên | Thanh và biểu tượng | Vạch chéo, giá trị và lý do, không rung |
| Phá băng | Mảnh băng rời lõi | Dấu nứt tại chỗ, không trail, bloom hay rung camera |
| Thông báo | Xuất hiện ngoài tâm | Thay chữ tại chỗ, không trượt hoặc dồn hàng |

## Trước và sau

[Ảnh trước, nguồn và thiết bị giả lập](../../C08_REVIEW.md). P1 ảnh hưởng đọc đòn, P2 ảnh hưởng nhận diện hoặc kiểm chứng. Cột sau để trống bằng chứng cho đến khi Claude có bản dựng mới.

| Lỗi | Mức | Trước | Điều kiện đối chiếu | Sau |
|---|---|---|---|---|
| V01 | P1 | Menu chặn quỹ đạo | Đếm đủ 5 cầu ở 844×390 có HUD | Chờ |
| V02 | P1 | Năm dòng che nhân vật | Một mục kỹ năng, trống quanh cung khiên | Chờ |
| V03 | P1 | Báo đòn bị cắt | Đọc trọn chữ, thấy ranh khi các vòng giao nhau | Chờ |
| V04 | P2 | Ảnh cạn còn 4 | Tách 0, yếu, sẵn sàng và đỡ chuẩn | Chờ |
| V05 | P2 | Áo choàng khó phân biệt | Nhận ra ba lớp qua dáng trên tuyết và cát | Chờ |
| V06 | P1 | Chữ nổi đè tài nguyên | Không mất ranh khi phá băng, có loot và số | Chờ |

Đã xem atlas cùng A-07 ở cỡ danh nghĩa 24/32 px nền sáng và 48 px nền tối. Bản đồ ở 24 px mất nét núi nhỏ, giữ ghim và nhãn. Chưa đo thao tác. Chụp cùng seed, góc, preset và HUD. Ghi SHA, máy, hệ điều hành, trình duyệt, zoom, chế độ giảm chuyển động và video, phân biệt máy thật với giả lập. Không dùng bảng minh họa để đóng lỗi.
