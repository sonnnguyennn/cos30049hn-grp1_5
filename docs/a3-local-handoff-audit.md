# Bàn giao audit A3 ngày 05/12/2026

**Sơn cần chốt một lượt Replay cùng Minh Sơn và Duy.** Trên đúng revision dùng cho gói, lấy mã phiên do browser tạo, chạy sender của Pi bằng ba vector VALIDATION, rồi giữ log Pi, access log backend và ảnh hoặc clip web có cùng mã. Tailscale và SSH qua LAN đều truy cập được trong lượt audit.

## Benchmark bàn giao Minh Sơn

[timings.csv](https://drive.google.com/file/d/1yn7EVeey3JzY8iWswgaRP-2I5IGC40ri/view) · [summary.json](https://drive.google.com/file/d/1PAtOT96SPwI1KFt_i1NZNlUd9RUv3fPt/view) · [Log, figure và SHA-256](https://drive.google.com/drive/folders/1egPq41w6zfytZS8MvxiiZxZvIO8lHPbg)

| Cỡ lô | Lượt đo | p50 (ms mỗi lần gọi) | p95 (ms mỗi lần gọi) | Dòng/giây |
| --- | ---: | ---: | ---: | ---: |
| 1 dòng | 600 | 1.836046 | 1.95708735 | 537.82 |
| 3 dòng | 600 | 1.9776185 | 2.11936435 | 1,462.65 |

Lượt `pi-predict-benchmark-20261123-140619` bắt đầu **14:07:10 ngày 23/11** (UTC+7). Pi 4 aarch64, Python 3.11.9, NumPy 2.4.6, XGBoost 3.2.0, SciPy 1.17.1, hai luồng, ba vòng mỗi cỡ lô. Mỗi vòng có 10 lần làm nóng và 200 lần đo. p50/p95 được tính bằng nội suy tuyến tính trên 600 lần gọi của mỗi cỡ lô. Phạm vi đo là `FrozenPrimaryPredictor.predict` gồm xác thực đầu vào và tạo DMatrix. Đọc tệp, nạp model, warm-up, kiểm sau đo và truyền mạng nằm ngoài phép đo.

Log chứa đúng JSON của summary, tổng nanosecond và số lượt khớp CSV. Figure khớp sáu số đã làm tròn. Ảnh terminal có timestamp **15:33:42** và các số của lượt `pi-predict-benchmark-ssh-20261123-153248`, nên lưu riêng ở local. Năm tệp trong folder Drive đã được tải lại và đối chiếu SHA-256.

## Trạng thái công việc

Main tại thời điểm audit là [c7a69b154f3725ea71576ef752fe210e78db95c4](https://github.com/sonnnguyennn/cos30049hn-grp1_5/commit/c7a69b154f3725ea71576ef752fe210e78db95c4).

| Người phụ trách | Việc | Đã xác minh | Còn chờ ai | Bước tiếp theo |
| --- | --- | --- | --- | --- |
| Minh Sơn | B26/B30, benchmark Pi | CSV, summary, log và figure đã nằm trên Drive. | Minh Sơn | Dùng số trên cho mục 6.2 và trích figure đúng lượt. |
| Duy | B21/B37, biểu đồ, lọc và xuất | [PR #33](https://github.com/sonnnguyennn/cos30049hn-grp1_5/pull/33) mở tại `fe903364cf026cf53a7aeb940825d402dc0ca739`. Năm tệp đổi dưới `frontend/src/app/ui/prediction/`. Code đã chia sẻ trên GitHub, chờ vào gói. | Duy và PM code | Rà qua chính PR #33 và thử trên revision ứng viên trước khi chốt hình/clip. |
| Minh Sơn và Duy | B16/B17/B24, sender và Replay | [PR #34](https://github.com/sonnnguyennn/cos30049hn-grp1_5/pull/34) đã merge tại `c7a69b1`. Có [sender](../scripts/pi_replay_sender.py), UI Replay và [biên nhận synthetic](pi-replay-local-result.json). Code cần trong ZIP/demo. | Sơn, Minh Sơn và Duy | Lấy một mã phiên từ browser, gửi từ Pi và ghi ba kết quả trên browser cùng mã đó. |
| Hiếu | B34/B36, pytest và README | [PR #35](https://github.com/sonnnguyennn/cos30049hn-grp1_5/pull/35) mở tại `dae6985f6669abb610781fe7aa1db5f3a0d7c4f8`. Đổi `backend/tests/test_analysis_history.py`, `README.md` và `docs/pi-replay-sender.md`. Docs mô tả layout ZIP và `SOURCE_COMMIT.txt`. | Hiếu và PM code | Rà qua PR #35. Gắn README vào ZIP cùng cấu trúc thực tế. |
| Hiếu, Duy và Sơn | B38/M07, ZIP và cài sạch | Chưa tìm thấy ZIP A3 ứng viên hoặc biên nhận cài từ đúng ZIP trong các nguồn kiểm. Các log 28/11 và 30/11 chạy từ checkout. | Hiếu giao ZIP và Duy cài lại | Chốt SHA nguồn, SHA-256 ZIP, giải nén ở thư mục mới, xác nhận nơi backend nạp model rồi giao kết quả của cả hai người. |
| Sơn, Minh Sơn và Duy | M08/M09, report và clip | [Doc nhóm](https://docs.google.com/document/d/1uV_Efz8_LDJHkhODRa0M_sm6PnpA8GDmo0fcfqrCjQk/edit) có bản nháp và phần 6.2–6.3 còn chỗ trống trong bản master. Một số tham chiếu còn trỏ `48dc2df`. Có bản vẽ và hai ảnh kiến trúc local, chưa xác nhận bản dùng cuối. Chưa tìm thấy PDF cuối hoặc clip/link video trong phạm vi kiểm. | Minh Sơn điền benchmark, Duy xuất PDF/clip, Sơn duyệt | Chốt hình, bằng chứng Replay và SHA của bản quay trước khi xuất bộ nộp. |

## Biên nhận Replay đã đối chiếu

- **Browser và sender trên laptop, dữ liệu synthetic.** Phiên `ses_6bae7dc5` trong biên nhận #34 được browser tạo/dừng, backend loopback. Nhãn `benign, benign, malicious`. Nhận 3, retry ghi 3 bản trùng và giữ tổng 3, đọc 2 + 1, sau Stop trả `409 session_stopped`. Biên nhận được đưa vào Git tại `e2c651405b0be550f06ca1f425dabbc7aaa2c290`. Biên nhận không ghi SHA của tiến trình backend lúc chạy.
- **Pi thật qua Tailscale ngày 28/11.** Hai phiên `ses_4a7bd139` và `ses_cd4df4f9` dùng backend `48a0a5125a108da3a076a78f95b0d5bfeb66266a`, checker [12ae4cec](https://github.com/sonnnguyennn/cos30049hn-grp1_5/commit/12ae4cec131d3583ffc10cad102cc237512a0ca9). Mã phiên khớp giữa JSON Pi và access log tương ứng. Nhãn VALIDATION `benign, malicious, benign`. Cả hai lượt nhận 3, retry ghi 3 bản trùng, heartbeat 204 và gửi sau dừng trả 409. Phiên do checker tạo.
- **Browser → Pi thật → backend → browser.** Chưa có mã phiên chung để đối chiếu giữa log Pi, backend và ảnh/clip web trong laptop, thư mục lab trên Pi, GitHub và Drive đã kiểm. Model SHA-256 của các lượt trên là `cb090afa6ad4c3618e20d7c5d635e89aa2d122667ea00835a0acc2f75a4455e6`.

## Checkout và gói phát hành

11 worktree đã đăng ký đều sạch ở thời điểm kiểm, gồm checkout chính `local-storage-cleanup`. Có 30 commit local không đi tới từ ref origin, nằm trong các nhánh lịch sử A2, custody và cleanup. Bản review này chỉ chứa trang bàn giao. Các sửa đổi của Duy và Hiếu tiếp tục ở PR tương ứng. Report handoff và hình kiến trúc local phục vụ PM/report. Chưa xác nhận các bản local này đã nằm trong bộ tài liệu cuối.

Drive hiện có [gói inference A2](https://drive.google.com/file/d/1LhNEY24WPIFIgJHeczQcz8DsqD4gszTc/view) và [ZIP log Pi → backend](https://drive.google.com/file/d/1MaVV8CK_ZQFTxp-TvVtzCI-f8rVJo5rm/view) trong [thư mục nhóm](https://drive.google.com/drive/folders/1NzrGrp0nBGbJqPX1Qksi5rIMxdADI47w). ZIP nguồn đã kiểm ngày 01/12 là bài **A2** tại `7d988c41b44bc497d8f429af747b6c5531082e21`. Trạng thái vị trí model trong ZIP A3 và việc một người khác cài đúng ZIP còn chờ. Backend hiện tìm mặc định `ml/experiments/xgb_frac1_seed42_lr01/model.json` và `ml/artifacts/manifests/primary_model_freeze_20261105.json`. Khi kiểm gói, đối chiếu các đường dẫn đó hoặc cấu hình model/freeze mà README phát hành chỉ định.
