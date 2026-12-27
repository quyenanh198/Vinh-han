# Tài nguyên và chuyên môn của năm nhân vật

Luật nằm trong [resource.js](../game/resource.js) và [mastery.js](../game/mastery.js). Bảng này nói lại bằng lời. Khi hai nơi khác nhau, code là đúng.

| Nhân vật | Tài nguyên | Nguồn | Tiêu | Trần | Mất khi | Khi thiếu |
| --- | --- | --- | --- | --- | --- | --- |
| Pháp Sư Băng | Dấu băng trên quái | Mỗi đòn thường trúng, 1 dấu | Vòng Sương khi đủ 5, nổ thêm 50% và lan 25% | 5 | 4 giây không trúng thêm | Vòng Sương vẫn dùng được, không nổ |
| Pháp Sư Lửa | Nhiệt | Chiêu có sát thương +22, đòn thường +3 (dừng ở 99) | Từ 70, chiêu mạnh thêm 15%. Lướt −25, khiên −40 | 100 | Nguội 10 mỗi giây | Đủ 100 thì khoá chiêu có sát thương tới khi còn 40. Đòn thường, lướt, khiên không bị khoá |
| Cung Thủ | Tập trung | Đứng yên +22 mỗi giây | Tên Xuyên Phá dùng hết, mạnh thêm tới 80% | 100 | Chạy −12 mỗi giây | Chiêu vẫn bắn, không cộng |
| Chiến Sĩ | Thủ lực | Không giơ khiên +20 mỗi giây | Đỡ thường 25, đỡ chuẩn 15 | 100 | Chỉ khi đỡ | Dưới mức thì khiên không chặn |
| Đấu Sĩ | Chuỗi đòn | Mỗi cú đấm trúng, 1 nấc, không tính số quái | Đấm Đất dùng hết, mỗi nấc +14% sát thương và hồi 1% máu | 5 | 4 giây không đánh trúng | Đấm Đất vẫn dùng được, không cộng |

Lửa còn có tầng cháy trên quái: đòn thường đặt 1 tầng, tối đa 5, giữ 4 giây. Vòng Lửa đốt hết, mỗi tầng +12%.

Mọi tài nguyên về trạng thái đầu khi đổi vùng, chết, hoàn điểm, đổi bộ hoặc đổi chuyên môn. Không có gì trong số này được lưu. Hồi máu và hồi năng lượng khi đánh trúng có mức trần mỗi giây, nên đông quái không thành bất tử.

## Chuyên môn

Mỗi nhân vật có hai chuyên môn, chọn một. Mở ở cấp 10, thêm một điểm mỗi 5 cấp, tối đa 13. Nút cuối cần 8 điểm ở các nút trên và đổi cách chơi. Đổi miễn phí ở trại.

| Nhân vật | Hướng 1, nút cuối | Hướng 2, nút cuối |
| --- | --- | --- |
| Băng | Băng Tiễn: phá băng dồn một mục tiêu | Kỷ Băng Hà: phá băng lan gấp đôi, đặt dấu cho quái gần |
| Lửa | Hoả Sơn: nổ xong lửa lan | Thiên Hoả: tầng cháy nổ mạnh hơn, ít nhiệt hơn |
| Cung | Thần Xạ: đủ 100 tập trung thì luôn chí mạng | Liên Tiễn: Mưa Tên làm chậm và cho tập trung |
| Chiến Sĩ | Thiết Vệ: đỡ chuẩn không tốn, hồi 8% máu | Liên Trảm: phản công lan 60% |
| Đấu Sĩ | Quyền Bá: đủ 5 nấc thêm 40% | Huyết Quyền: hồi máu gấp ba |
