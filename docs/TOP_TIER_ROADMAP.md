# Vĩnh Hàn · Roadmap solo PvE G0–G5

Bản điều phối sau [PR #29](https://github.com/quyenanh198/Vinh-han/pull/29). Đọc [audit](GAMEPLAY_AUDIT.md) trước khi nhận việc. [Thiết kế chi tiết V1](TOP_TIER_ROADMAP_V1.md) giữ công thức, phương án, pros/cons và mã hạng mục để tra cứu. Khi khác nhau, dùng phân công và thứ tự ở đây. Không tự khởi chạy từ tài liệu.

## Quyền sở hữu

| Phạm vi | Claude | ChatGPT |
|---|---|---|
| Gameplay và hệ thống | Toàn bộ code, balance, AI, save, migration, economy, kiểm thử | Minh họa trạng thái dựa trên luật đã chốt |
| Renderer và âm thanh | Three.js, shader, particle, mixer, camera, âm thanh, tối ưu, nạp và giải phóng tài sản | Hình gốc, texture, sprite, mẫu VFX, bảng nhịp và nhận xét hình ảnh |
| Nhân vật và cảnh | Mọi script Blender, rig binding trong game, chuyển đổi, đóng gói và tích hợp | Concept, turnaround, vật liệu, mẫu pose, tài sản tạo hình và kiểm hình |
| UI | HTML/CSS/JS, input, bố cục chạy thật, accessibility, bản địa hóa | Mockup, icon, kiểu chữ, kích thước, trạng thái, khoảng cách và quy tắc co giãn |
| QA | Chạy test, tái hiện lỗi, đo và lưu kết quả kỹ thuật | Đối chiếu ảnh, phản hồi về độ rõ, nhất quán và sai lệch so với mẫu |

Claude sở hữu mọi thay đổi thực thi kể cả script sinh asset, cấu hình build, CI và dữ liệu runtime. ChatGPT giao nguồn và bản xuất hình trong thư mục đề xuất `art/<mã>/<phiên-bản>/`, kèm bảng thông số Markdown. Claude đưa bản đã duyệt vào `game/`. Không ghi đè GLB, JSON đóng gói hoặc save ở bước thiết kế. Người vận hành máy thật ghi phép thử. Chủ dự án quyết định phát hành. Chưa có lệnh deploy.

## Đợt đầu có thể làm song song

| Thứ tự | Người nhận | Đầu ra và tiêu chí đóng |
|---|---|---|
| 1A · B-01 | Claude | Viết test tái hiện P1-01 trước. Truyền class hồ sơ qua mọi nguồn rơi đồ thường, boss, Siege. So 25 cặp class với seed cố định. So thuộc tính, tên, mô tả và RNG, tách ID tự tăng. Không đổi tên đồ đã lưu. Kiểm tra cả nhãn xem trước |
| 1B · A-00 | ChatGPT | Bảng chuẩn 5 nhân vật, mẫu nền sáng/tối, hình thu nhỏ, phân cấp nguy hiểm. Đề bài ở [ART_DIRECTION](ART_DIRECTION.md). Có thể bắt đầu từ danh mục GLB trong audit |
| 1C · C-08 | Claude | Cung cấp ảnh gốc cùng SHA, góc zoom, thời điểm và preset theo A-00. Ghi điểm phát thật hay dự phòng của từng model. Dùng công cụ sẵn có nếu đủ |
| 2A · A-01–03 | ChatGPT | Sau 1B và ảnh 1C, giao bộ mẫu Ice, Warrior và Brute kèm lớp tách, ảnh xám, mẫu giảm chuyển động và nhận xét trước/sau |
| 2B · C-08/U-06 | Claude | Sau 2A, tích hợp từng nhóm bằng nhánh riêng. So logic hit, bán kính, thời gian, số lần phát và chi phí vẽ. Có cách quay lại asset trước |
| 3 · C-09 | Claude và người thử | Thu JSON, ảnh, video và phản hồi theo máy. ChatGPT đánh dấu khung bị che. Claude xử lý lỗi runtime. G1 chỉ đóng khi bằng chứng đạt |
| Song song sau 1A · B-02 | Claude | Lập bảng nguồn, tiêu hao, giới hạn và reset cho 5 class. Chốt hành vi thiếu tài nguyên trước khi đặt tên hay yêu cầu icon. Dùng fixture trước cân bằng |

**Điểm dừng khi thiếu máy.** Giữ G1 mở. Có thể tiếp tục B-01, B-02, thiết kế A-04 và công cụ đo. Không lấy kết quả giả lập để chốt ngưỡng cân bằng hoặc công bố beta.

## Backlog và phụ thuộc

Các mã F/C/B/E/U/T giữ nghĩa theo V1. Claude thực hiện phần kỹ thuật của tất cả mã này. A-xx là gói đồ họa do ChatGPT thực hiện. Mỗi hàng có thể chia thành PR nhỏ theo mã. Không gộp chỉnh hệ số với thay mỹ thuật khi đang so A/B.

### G0 · Giữ nền đã nghiệm thu

- **F-01–09** theo [G0](G0_ACCEPTANCE.md). Khi chạm stat hoặc loot, so snapshot và replay cùng seed. Khi chạm save, thử bản cũ, hỏng, đầy bộ nhớ, import/export, khôi phục, bảo toàn điểm và ngọc. Nếu sai, dừng merge và giữ bản gốc.
- **T-01/02** kiểm tra bước mô phỏng cố định, tách trạng thái từng hồ sơ và nhận diện lỗi phụ thuộc thứ tự. Gắn test mới với từng lỗi tái hiện. ChatGPT giữ danh mục hình gốc và tên liên kết để so khi đổi asset.

### G1 · Đọc và phản ứng được trong giao tranh

- **C-01–04** duy trì hàng đợi, hủy lệnh, pha cast, tường, va chạm và bài tập trại. Chạy lại khi đổi input hoặc thời điểm animation. So thao tác ngắn và giữ nút, đổi vùng giữa chiêu, 30/60/120 Hz.
- **C-05–07** giữ bài tập Ice đủ dấu, Warrior bấm sớm/đúng/muộn, boss đổi pha và bị ngắt. A-01–03 phải diễn đạt đúng sự kiện thật. Không nới hitbox cho khớp vệt sáng.
- **C-08–09** theo đợt đầu. Thử desktop và điện thoại thật tầm trung, tách riêng Chromium giả lập. So cùng cảnh, zoom, mức hiệu ứng và thao tác. Ghi lượng mẫu, p95 khung ≤20 ms desktop và ≤40 ms mobile, p95 bước mô phỏng ≤8 ms lúc ≥100 quái sống. Không đủ quái thì ghi thiếu mẫu. Lưu cả nhận xét người chơi về thời điểm bị trúng, khả năng đếm cầu và hướng khiên. Dùng [hướng dẫn](G1_DEVICE_CHECK.md).

### G2 · Năm class và lựa chọn build

| Mã | Sau | Claude thực hiện và kiểm chứng | ChatGPT giao |
|---|---|---|---|
| B-01–02 | G0 | Theo đợt đầu. Kiểm tra chuyển class, chết, hồi sinh, đổi vùng, load lại, giá trị biên và thiếu tài nguyên | A-04, biểu tượng tài nguyên sau khi chốt trạng thái |
| B-03–05 | B-02 | Đặc trưng Fire/Archer/Brawler, mastery, hoàn điểm, luật gem và proc. Thử đổi nhánh và tháo gem không nhân đôi, không mất điểm | A-04 và A-05, hình chiêu, icon nhánh, trạng thái khóa |
| B-06–08 | B-01, B-05 | So DPS dự kiến với log, đường tăng trưởng, affix và giao dịch chế đồ. Thử thiếu nguyên liệu, hủy và lặp yêu cầu. Kiểm kê trước/sau | A-05, phân cấp độ hiếm bằng viền và ký hiệu |
| B-09–11 | B-06–08 | So trang bị, lưu build, mô phỏng nhiều seed, preview nhập save và rollback bằng bản sao. Ghi sai lệch dự báo và kết quả người chơi | A-05, màn so sánh, cảnh báo và bản xem trước |

Đóng G2 khi mỗi class có ít nhất hai build khác cách chơi, cùng ngân sách và cùng bộ thử đơn mục tiêu, nhóm và sống sót. Công bố seed, cấp, đồ, thời gian hạ, tử vong và chi phí. Chốt ngưỡng trước phép thử. Nếu một build vượt trội mọi bài, cân bằng lại trước khi mở khóa nội dung dựa trên số đó.

### G3 · Bản đồ, boss và Siege

- **E-01–04, E-09** sau chuẩn sức mạnh G2. Claude kiểm tra đường đi, điểm xuất phát và thoát, vai trò địch, ba vùng, ba boss, modifier và nhận thưởng đúng một lần. ChatGPT giao A-06 theo từng vùng. Duyệt một đấu trường với cảnh báo trước khi nhân rộng.
- **E-05–08** sau kiểm tra đường đi. Claude triển khai tuyến, hành vi đồng minh, vàng, lựa chọn nâng cấp, dự báo wave và tổng kết. ChatGPT giao A-07 cho tuyến, vai trò, nguy hiểm và phần thưởng.
- **E-10** chạy đủ 20 wave, cả thất bại, retry và rời giữa trận. Lưu seed, số lính, diễn biến kinh tế và kết quả. Đóng khi thấy rõ nguyên nhân thua, không nhân thưởng và thử thách lặp lại được.

### G4 · Beta

- **U-01–05** dùng A-05/A-07. Claude kiểm tra HUD, chạm đa điểm, xoay màn hình, túi đồ, cây và Siege trên 360×800, 390×844, 844×390, tablet và desktop. Không che cảnh báo, cắt chữ hoặc để nút chính ngoài vùng chạm.
- **U-06–10** dùng A-08. Kiểm tra trạng thái không âm thanh, giảm chuyển động, độ tương phản, phụ đề hoặc tín hiệu thay thế, hướng dẫn, thuật ngữ và tiếng Việt đủ dấu.
- **T-03–07, T-09** đo trước khi đổi thuật toán, cache, pool và nạp tài sản. So tải lạnh, đổi vùng 10 lần và Siege 30 phút, kiểm tra số tài nguyên, p95 và lỗi. T-08 offline tùy chọn, tách khỏi bản bắt buộc. Cần ma trận máy, không còn P0/P1 mở.

### G5 · Sẵn sàng phát hành

- **T-10** Claude lập bản kê phiên bản, kiểm tra khôi phục save và diễn tập quay lui trong môi trường cô lập. ChatGPT giao A-09 từ bản đã duyệt. Đối chiếu ảnh với đúng phiên bản.
- Bằng chứng gồm SHA, CI, thay đổi, hạn chế, người quyết định và quy trình hỗ trợ. Chuẩn bị xong không cấp quyền xuất bản. Không production, migration phá dữ liệu, PvP hoặc marketplace.

## Quy tắc bàn giao

1. Ghi mã việc, người nhận, SHA gốc, phụ thuộc, danh sách file và cách kiểm tra trong [HANDOFF](../HANDOFF.md). Chỉ một người sửa một file tại một thời điểm.
2. Trạng thái lần lượt là đề xuất, đang làm, đã giao, đã tích hợp, đã kiểm chứng. Thiếu máy ghi rõ chờ máy. Mẫu hình có thể trả lại kèm một ảnh chú thích và điều kiện tái hiện.
3. Mỗi gói hình ghi nguồn, quyền sử dụng, kích thước, alpha, trục, pivot, tên xương nếu có, phiên bản và phương án Low. Claude kiểm tra tên, đường dẫn, đóng gói, test local rồi CI đúng SHA. PR hình và PR tích hợp liên kết nhau.
4. Nếu có xung đột giữa mẫu và luật, Claude giữ luật hiện hành, ChatGPT chỉnh mẫu. Đổi luật cần đề xuất gameplay riêng. Mọi thay đổi schema cần bản sao, kiểm tra phục hồi và phê duyệt riêng.
