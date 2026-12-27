# A-04 · Ba cặp đòn và năm tài nguyên

Các hình dưới là thiết kế của ChatGPT tạo bằng ImageGen dựa trên [A-00](../../A-00/v01/heroes.png). Đối chiếu [quy tắc ở nhánh Claude](https://github.com/quyenanh198/Vinh-han/blob/098ef72ba7a9bd5986d5dfb90e7cea3f22e31c7b/game/resource.js) trước tích hợp. PNG 1774×887 vẽ đòn thường bên trái, chiêu đặc trưng bên phải. Không dùng vị trí hình nộm trong tranh để tính phạm vi.

![Lửa](fire.png)

**Cầu Lửa / Vòng Lửa.** Đầu giọt vàng, đuôi cam mở. Chấm sáng trên mục tiêu biểu thị cháy. Vòng màu đỏ có răng thuộc địch. Tách cột lửa bung tại điểm trúng khỏi vòng báo. Không dùng hình tim của lõi minh họa làm dấu hồi máu. Khi Low, giữ đầu đạn và đốm cháy, bỏ tàn. Nhiệt của nhân vật và cộng dồn cháy trên từng quái là hai thông tin khác nhau.

![Cung](archer.png)

**Bắn Tên / Tên Xuyên Phá.** Tên thường là nét ngà mảnh. Chiêu xuyên có đầu lá lớn, gân giữa trắng, đuôi chẻ và viền xanh rừng trên nền cỏ. Khi giảm chuyển động chỉ giữ đầu tên và một dấu xuyên tại mục tiêu. Không dùng làn sáng toàn màn.

![Đấu Sĩ](brawler.png)

**Liên Quyền / Đấm Đất.** Tia ngắn từ găng, không có cung khiên. Nứt góc cạnh khi kết thúc chuỗi, chỉ hiện dấu cộng khi thực nhận máu. Low bỏ đá bay. Dùng cùng điểm trúng với mô phỏng.

## Bảng 15 hình tài nguyên

![Các trạng thái](resources.png)

PNG RGBA 1619×971. Tránh chia đều toàn ảnh. Mỗi ô **310×320**, gốc tại góc trên trái theo px. Tọa độ x lần lượt 34, 344, 654, 964, 1274. Tọa độ y lần lượt 0, 322, 642. Điểm neo giữa ô. Đã đo cả 15 ô ở ngưỡng alpha trên 10%, không có hình chính chạm mép. Dùng cùng kích thước kể cả khi chuyển trạng thái. Thử bản 24/32/48 px, không kéo méo.

| Cột | Hàng 1 rỗng | Hàng 2 có tích | Hàng 3 | Quy tắc |
|---|---|---|---|---|
| Dấu băng | 0 | 1–4 | 5 | Đếm theo mục tiêu, không theo cầu |
| Nhiệt | 0 | Có nhiệt và chưa khóa | Đã khóa | Từ 70 thêm chữ “Nóng”. 100 khóa chiêu gây sát thương chủ động. Giữ gạch chéo khi nguội cho tới khi mở lại ở ≤40. Không khóa đánh thường |
| Tập trung | 0 | Dưới 100 | 100 | Thanh liên tục. Đừng báo khóa khi có thể bắn yếu hơn |
| Thủ lực | 0 | Trên 0 và dưới 25 | Từ 25 | Sẵn sàng dùng lực khác với đỡ chuẩn. Phân biệt [khiên](../../LAYERS.md) |
| Chuỗi đòn | 0 | 1–4 | 5 | Hiển thị năm nấc, trả rỗng khi hết chuỗi |

Độ đầy hiển thị bằng nấc hoặc số thực của game. Dùng dấu gạch chéo riêng cho quá nhiệt. Khi hiệu ứng tắt, luôn giữ viền và nhãn. Chờ kiểm hình ở bản dựng, chưa thay tệp runtime.
