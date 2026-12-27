# Số đo cân bằng G2 và G3

Đo bằng luật thật, không vẽ hình, người chơi mô phỏng trong [pilot.mjs](../tools/pilot.mjs). Đây là máy đánh, không phải người. Dùng để tìm lệch lớn, không dùng để đóng cổng.

Chạy lại: `npm run balance`, `npm run siege`, `npm run perf`.

## Ba kiểu trận, trung vị 4 seed, giây

Hạ Bà Chúa Sương một mình (trùm), 14 quái (bầy), 8 quái có Kẻ Nghiền Xương (chốt). Mọi trận đều thắng, trung bình 0 lần gục.

| Nhân vật | Hướng | Trùm bậc 1 | Trùm bậc 8 | Bầy bậc 8 | Chốt bậc 8 |
| --- | --- | --- | --- | --- | --- |
| Băng | 1 / 2 | 20 / 20 | 24 / 36 | 5,8 / 6,3 | 6,7 / 7,3 |
| Lửa | 1 / 2 | 12 / 12 | 20 / 27 | 3,9 / 4,1 | 3,2 / 4,7 |
| Cung | 1 / 2 | 9 / 7 | 14 / 15 | 3,6 / 4,3 | 4,1 / 4,5 |
| Chiến Sĩ | 1 / 2 | 12 / 12 | 32 / 28 | 4,7 / 4,1 | 4,8 / 4,6 |
| Đấu Sĩ | 1 / 2 | 24 / 24 | 29 / 30 | 7,0 / 6,8 | 5,8 / 6,1 |

Nhận xét:

- Cả mười hướng đều dùng được. Cung thủ hạ trùm nhanh gấp khoảng hai lần nhóm cận chiến. Chưa chỉnh, chờ người chơi thật.
- Trùm chết nhanh hơn mốc 45–90 giây ghi trong V1. Người thật chậm hơn máy vì phải né và ngắm, nên cần đo người trước khi tăng máu trùm.
- Hai hướng của một nhân vật gần như bằng nhau ở bậc 1 vì chuyên môn mở từ cấp 10.

## Thủ thành 20 đợt

20 lượt (5 nhân vật, bậc 1 và 6, 2 seed) với cách mua đơn giản: thắng 20/20, dài 16 đến 20 phút, lửa còn 32% đến 100%, đồng đội gục 0 đến 7 lần, không ai nâng được hết mọi thứ. Lượt không mua gì thua ở đợt 10 đến 13. Như vậy việc dùng vàng quyết định thắng thua.

Trước đây sức đồng đội đi theo đồ của người chơi. Giờ sức đi theo cấp của trận và bậc mua trong trận. Nhân vật khác đã luyện chỉ cộng tối đa 15%.

## Tốc độ

- Một bước luật, đo trên máy Mac: 110 quái p95 khoảng 0,5 ms, 220 quái p95 khoảng 1,1 ms, mốc là 8 ms. Vì vậy **không** làm chỉ mục không gian và kho dùng lại đối tượng. Làm thêm chỉ tăng rủi ro.
- 20 lần đổi vùng: số khối hình 216 lên 218, ảnh nền giữ 91. Thủ thành 45 phút trong game: khối hình 269 lên 298 rồi đứng, quái trong danh sách không quá 76.
- Tải lần đầu trên màn dọc: 21,1 MB còn 8,4 MB, vì chỉ tải nhân vật đang xem. Máy tính vẫn khoảng 21 MB.
- Chưa có số đo trên điện thoại thật: **thiếu máy**.
