# A-06 · Địa hình và chuyển pha

Ba bản thiết kế raster 1536×1024 do ChatGPT tạo cho Vĩnh Hàn. Xem cảnh ở trên và so mẫu vật liệu, vật cản, bóng đen và tư thế ở dải dưới. Tham chiếu [vùng](https://github.com/quyenanh198/Vinh-han/blob/098ef72ba7a9bd5986d5dfb90e7cea3f22e31c7b/game/data.js) và [ngưỡng máu](https://github.com/quyenanh198/Vinh-han/blob/098ef72ba7a9bd5986d5dfb90e7cea3f22e31c7b/game/encounter.js). Tỷ lệ nhân vật được phóng đại để duyệt hình. Dùng kích thước, góc nhìn, đường đi và vùng trúng thật khi ghép.

| Cảnh | Đường đi và vật cản | Nhận diện trùm khi bỏ màu | Tín hiệu chuyển pha đề xuất |
|---|---|---|---|
| [Nghĩa Địa Sương](grave.png) | Đất nâu mờ, rêu mép đường. Bia có chân đế và bóng tiếp đất. Không cho đá vụn bóng đậm | Kẻ Đào Mộ có vai rộng, sừng cong, chùy ngang | Hai hình đầu cùng pha, lấy hình đầu làm chuẩn. Còn ≤60% mở vết nứt chữ X. Chỉ giơ chùy khi thực sự chuẩn bị đập theo [A-03](../../A-03/v01/brute.png) |
| [Hầm Mộ Vua Cốt](crypt.png) | Phiến sa thạch phẳng, trụ sọ và cờ tím sát tường. Đặt đuốc sau đường biên | Vua Hài Cốt có kiếm bản rộng và vương miện | ≤65% tách tay kiếm khỏi vai. ≤30% xòe áo choàng và tách đỉnh miện. Bỏ tia tím ở Low |
| [Đồng Băng Nứt](frost.png) | Tuyết tím nhạt, khe nhỏ ít tương phản, cụm băng cao chỉ ở biên cứng | Bà Chúa Sương có thân lơ lửng, tà áo rách, miện ba chóp | ≤65% mở rộng hai tay. ≤35% nâng miện thành quạt, gắn sát đầu để tránh nhầm với đạn hoặc cầu của người chơi |

## Ghép cảnh và kiểm chứng

- Cổng vòm xanh ngọc ở góc xa minh họa điểm ra. Chỉ đặt ở vị trí thoát thật, tắt lõi khi chưa khả dụng. Đặt vật cản cao theo va chạm hiện có. Không thay đổi đường đi để khớp tranh.
- Vòng nguy hiểm dùng mép than tím ngoài, nét sáng sát mép trong và lớp đỏ mỏng. Không đổi bán kính. Vòng trên bảng chỉ thử tương phản, không gán cho mọi đòn. Giữ đường biên khi mất bloom. Khi ngắt đòn bỏ vùng sát thương, giữ tư thế choáng.
- Đã xem ba bản ở 285×190. Thấy đường viền cả trên tuyết và nền ấm. Bản nghĩa địa có hai dáng đầu gần trùng. Quạt băng rời trên tranh cần ghép sát miện khi dựng. Không dùng số mảnh trong tranh làm số đạn.
- Claude kiểm tra ở góc chơi thật trước, đúng và sau từng mốc HP, đặt nhân vật sát biên sáng và tối, bật số sát thương và đồ rơi. So Low, High, giảm chuyển động. Chưa có model, texture lát lặp, kiểm tra va chạm hay video sau ghép. Giữ model và rig cũ đến khi duyệt.
