# Vĩnh Hàn · Kiểm toán gameplay và đồ họa

**Mốc kiểm tra [7db32cc](https://github.com/quyenanh198/Vinh-han/commit/7db32cc2808530dcbde642d5fd5c1a2e1b085228) sau PR #29.** Solo PvE, G0–G5. [Phân công và thứ tự làm](TOP_TIER_ROADMAP.md) · [Bản gốc gồm bảng chỉ số và mô phỏng](GAMEPLAY_AUDIT_V1.md).

## Kết luận để ra quyết định

Ưu tiên một trận có thể đọc được khi Ice đủ năm cầu và Warrior đỡ giữa nhiều đợt cảnh báo. Khoan thay cả năm mô hình trước khi kiểm chứng hai tình huống này. Song song, Claude tách nốt dữ liệu vật phẩm để việc đổi nhân vật trên giao diện không quyết định tên đồ rơi của hồ sơ khác.

Đã đọc mã, cấu hình, danh mục tài sản, handoff, báo cáo và [CI main](https://github.com/quyenanh198/Vinh-han/actions/runs/52072245759). Lượt audit này chưa xem bản dựng trực tiếp hoặc đo máy thật. Nhận xét về độ rõ bên dưới là **rủi ro cần kiểm tra**. Không có kết luận về độ đẹp, tốc độ GPU hoặc tỷ lệ thắng trên thiết bị.

## Vòng chơi và giới hạn bằng chứng

Người chơi chọn một trong năm nhân vật, di chuyển và đánh thường tự động hoặc chỉ định mục tiêu, chủ động dùng kỹ năng, nhặt trang bị và ngọc, phân điểm rồi thử vùng khó hơn hoặc thủ thành. Cùng sáu vị trí kỹ năng giúp dùng chung save. Khác biệt thực tế đến từ tầm đánh, hiệu ứng đòn, nhịp kỹ năng và quyết định của người chơi.

| Hệ thống | Đã có | Điểm chưa chứng minh |
|---|---|---|
| G0 | [Nghiệm thu nền tảng](G0_ACCEPTANCE.md), sao lưu và kiểm tra save, replay, kiểm tra tài sản | Khôi phục bản cũ vẫn phải kiểm tra lại khi thay schema. localStorage phụ thuộc trình duyệt |
| G1 C-01–04 | Hàng đợi 120 ms, pha cast, va chạm, tập tại trại | Độ trễ hàng đợi chỉ đo lệnh thành công. Cần đếm cả lần bấm hụt |
| G1 C-05–07 | Ice tích dấu và phá băng, Warrior đỡ theo hướng, boss có stagger và cảnh báo nhiều đợt | Khả năng nhận biết, canh đòn và phản ứng trong trận đông |
| G1 C-08–09 | Kiểm tra mixer 5 model, âm và hình theo sự kiện, xuất JSON cục bộ | Chưa có biên bản máy thật. CI không xác nhận bàn tay khớp điểm phát chiêu hoặc cảnh báo nhìn thấy được |
| G2 | [PR #29](https://github.com/quyenanh198/Vinh-han/pull/29) tách quy tắc chiến đấu theo hồ sơ. Checkpoint 35 ghi 109 test và 25 cặp đổi class | B-01 còn loot và giao diện. Chưa chứng minh hai build khả dụng mỗi class |
| G3–G5 | Có game thủ thành và bản đồ làm nền | Chưa có hồ sơ nghiệm thu Siege 2.0, beta hoặc release |

Trong [bài thử có kiểm soát](G1_COMBAT_DRILL.md), Ice dùng Nova đủ dấu phá băng 9 lần, đánh thường 0 lần. Warrior bấm trước 250 ms đỡ chuẩn 3 lần, trước 50 ms chưa kịp kích hoạt. Đây là kết quả của kịch bản gọi thẳng kỹ năng. Khi đọc số, tách sát thương một đòn, DPS lý thuyết, tổng sát thương bài thử và thời gian diệt mục tiêu. Đối chiếu [skillStats, dps và attack](../game/data.js) với log thực chiến trước khi cân bằng. Không lấy điểm gợi ý trang bị làm DPS thực.

## Phát hiện chuyển thành công việc

P1 ảnh hưởng đọc đòn, dữ liệu hoặc quyết định nghiệm thu. P2 ảnh hưởng tính nhất quán và khả năng mở rộng. Mỗi hàng ghi phần có thể kiểm tra lại.

| Mã | Quan sát và tác động | Cách xác minh hoặc sửa | Chủ trì |
|---|---|---|---|
| P1-01 | [rollItem và use](../game/data.js) đọc và đổi GEAR.weapon cùng UNI[0]. [Game](../game/game.js) gọi rollItem không truyền class. Có rủi ro sai tên khi mô phỏng xen kẽ. Chưa có bằng chứng mất đồ | B-01. Cố định seed, hồ sơ và cấp. Đổi class UI rồi so tên, mô tả, base, mod, số lần rút RNG cho đồ thường và unique | Claude |
| P1-02 | [guardArc](../game/main.js) dùng màu, độ đục và phóng to. Giảm chuyển động bỏ phóng to. Hai trạng thái có thể khó phân biệt | A-02. So đỡ thường, chuẩn và cạn lực bằng ảnh xám, Low, không âm thanh. Claude giữ nguyên góc 120° | ChatGPT |
| P1-03 | [Vòng cảnh báo](../game/fx.js) có ưu tiên riêng. Test đối tượng còn sống chưa xác nhận biên vòng qua lớp cầu, số sát thương và địa hình | A-01–03. Chụp cùng góc trước và trong đợt chồng chiêu. Nếu biên khuất do phép vẽ, giao Claude xử lý | ChatGPT |
| P1-04 | [Clip Cast](../game/main.js) lấy mẫu theo mô phỏng. Mốc 42% là mốc logic. Khi thiếu handR, hiệu ứng có thể dùng điểm dự phòng | A-03. So từng model tại khởi động, phát, hồi. Ghi rõ dùng xương hay điểm dự phòng. Claude sửa liên kết và mixer | ChatGPT |
| P1-05 | [HUD](../game/index.html) có breakpoint 820 px, màn thấp và pointer coarse. Chưa thấy safe-area-inset trong file này | U-02. Thử 390×844 và 844×390 với thanh trình duyệt, tai thỏ và thao tác hai ngón. Lưu ảnh nếu mất nút | Claude |
| P2-06 | [Khởi động](../game/main.js) yêu cầu cả năm model. [Trang game](../game/index.html) tham chiếu Three.js CDN và font từ xa | T-06/07. Đo tải lạnh, tải lại và lỗi mạng. So tải sớm với tải theo lựa chọn, giữ khả năng đổi class | Claude |
| P1-07 | [frame-meter](../game/frame-meter.js) lưu cửa sổ hữu hạn. Mẫu đông có thể trống, khoảng chờ bàn phím và màn hình chưa đo | C-09. Lưu mẫu theo máy, lượt và preset. Giữ riêng lần bị từ chối và phản hồi người chơi | Claude |

## Kiểm kê phục vụ đồ họa

Kích thước dưới đây tính theo blob Git, chưa nén truyền tải. Không quy đổi trực tiếp sang bộ nhớ GPU.

| Nhân vật | GLB và byte | Đặc điểm cần đọc ở góc chơi | Hướng tạo hình đề xuất |
|---|---|---|---|
| Băng | mage.glb · 2 847 456 | Tích dấu, đếm cầu, phá băng | Tinh thể có lõi đặc, khe tối giữa cầu |
| Lửa | fire.glb · 3 017 844 | Nổ lan và cháy kéo dài | Giọt lửa dựng đứng, tàn nhỏ, tránh vòng kín giống đòn boss |
| Cung | archer.glb · 3 033 360 | Hướng bắn, khoảng cách | Cánh cung cong, đường tên thuôn, đầu tên sáng |
| Chiến Sĩ | warrior.glb · 3 293 088 | Hướng khiên, đỡ chuẩn | Mảng khiên rộng, đường khía và viền kép |
| Đấu Sĩ | brawler.glb · 2 455 064 | Nhịp đấm, hồi máu | Găng lớn, vệt ngắn theo nắm đấm, dấu hồi tách khỏi hit |

Năm GLB tổng **14 646 812 byte**. Thêm mobs.json 1 056 892 và props.json 1 308 451 byte. [Blender](../blender/) có script dựng hình. [build.sh](../build.sh) gọi mage.py, cần xác minh đường xuất từng hero trước khi thay model. [Low](../game/quality.js) tắt bloom và trail, mật độ 0,35. Thiết kế duyệt ở Low trước, sau đó thêm chi tiết ở High. Auto có thể dùng cấu hình cũ, tránh dùng để so máy.

## Điều kiện đổi trạng thái

Dùng [quy trình đo](G1_DEVICE_CHECK.md) và [phiếu đồ họa](ART_DIRECTION.md). Cần SHA, cảnh, thiết bị, cách nhập, preset, số mẫu, ảnh hoặc video, lỗi và nhận xét. Nếu thiếu dữ liệu, ghi thiếu. Không lấy số test hoặc PR đã merge thay cho nghiệm thu. Bản V1 lưu các giả thuyết và số liệu lịch sử, không tự động mở lại lỗi đã sửa.
