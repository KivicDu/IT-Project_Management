# Luồng tương tác Chatbot AI và bố cục trang kế hoạch cưới

> **Task:** BKHNK-44 · WBS 1.1.3.4 · Người thực hiện: TV3 (Phạm Anh Huy)
> **Đầu vào:** Figma WEBmate (22 màn hình), Sitemap (BKHNK-45), Acceptance Criteria AC02, AC03, AC08 (BKHNK-46)
> **Dùng cho:** BKHNK-62 (layout), BKHNK-88 (trang kế hoạch), BKHNK-119 và BKHNK-183→185 (chatbot)

## 1. Mục tiêu

- Chọn cách đặt chatbot vào giao diện sao cho cặp đôi hỏi được **ngay trong lúc đang làm việc**, không phải rời trang.
- Thống nhất **các trạng thái** của khung chat (đang trả lời, lỗi, hết lượt…) trước khi code.
- Chốt **bố cục trang kế hoạch cưới / Tổng quan**: phần nào hiện trước, số liệu nào cần có.

## 2. Hai điểm vào của chatbot

| Điểm vào | Vị trí | Khi nào dùng |
|---|---|---|
| **Nút nổi (widget)** | Góc phải dưới, có ở mọi trang của cặp đôi (trừ trang Trợ lý AI) | Hỏi nhanh khi đang xem Công việc, Ngân sách… |
| **Trang Trợ lý AI** (`/app/tro-ly-ai`) | Mục "Trợ lý AI" trên sidebar, có nhãn `AI` | Hỏi dài, xem lại lịch sử các cuộc trò chuyện |

Hai nơi dùng **chung một khung chat** (`ChatPanel`). Câu hỏi gửi từ widget cũng xuất hiện trong lịch sử của trang Trợ lý AI.

## 3. Luồng gửi một câu hỏi

```mermaid
sequenceDiagram
    actor U as Cặp đôi
    participant FE as Frontend (ChatPanel)
    participant BE as Backend /api/ai/chat
    participant DB as SQL Server
    participant G as Google Gemini

    U->>FE: Gõ câu hỏi hoặc bấm câu hỏi nhanh
    FE->>FE: Hiện tin nhắn của người dùng + "WedMate đang trả lời…"
    FE->>BE: POST { conversationId, message }
    BE->>DB: Lưu câu hỏi, lấy 20 tin gần nhất
    BE->>DB: Lấy ngữ cảnh: ngày cưới, ngân sách, công việc, khách mời, nhà cung cấp có thật
    BE->>G: System prompt + ngữ cảnh + lịch sử + câu hỏi
    alt Gemini trả lời kịp
        G-->>BE: Câu trả lời
        BE->>DB: Lưu câu trả lời
        BE-->>FE: { conversationId, message }
        FE-->>U: Hiện câu trả lời (markdown: bảng, danh sách)
    else Lỗi / quá 20 giây
        BE-->>FE: { message lỗi thân thiện, retryable: true }
        FE-->>U: Thông báo lỗi + nút "Thử lại"
    end
```

**Nguyên tắc:**
- API key Gemini **chỉ nằm ở backend**, frontend không bao giờ gọi Gemini trực tiếp.
- AI chỉ được giới thiệu nhà cung cấp **có trong CSDL** (AC08, chống bịa đặt).

## 4. Các trạng thái của khung chat

| Trạng thái | Hiển thị | Thao tác |
|---|---|---|
| Trống (cuộc mới) | Lời chào + 3 gợi ý: *Gợi ý ngân sách*, *Cách tiết kiệm chi phí?*, *Lập checklist tháng này* | Bấm gợi ý = gửi luôn câu đó |
| Đang trả lời | Bong bóng "đang gõ" ba chấm; ô nhập và nút gửi bị khóa | Không gửi chồng câu |
| Đã trả lời | Câu trả lời dạng markdown (bảng phân bổ ngân sách, danh sách việc đánh số) | Hỏi tiếp trong cùng cuộc |
| Lỗi kết nối / quá thời gian | Thông báo đỏ nhẹ: "AI đang tạm gián đoạn…" + nút **Thử lại** | Thử lại gửi đúng câu cũ, không mất câu hỏi |
| Hết hạn mức trong ngày | "Bạn đã dùng hết lượt hỏi hôm nay" | Ô nhập bị khóa đến ngày mai |
| Câu hỏi ngoài chủ đề cưới | AI từ chối nhẹ nhàng và gợi ý câu hỏi liên quan | — |

Giới hạn nhập: không rỗng, tối đa 2000 ký tự. Phím **Enter** để gửi, **Shift + Enter** để xuống dòng.

## 5. Bố cục trang kế hoạch cưới (Tổng quan)

Thứ tự trên trang, từ trên xuống, theo Figma màn hình "05 · Tổng quan":

```
┌──────────────────────────────────────────────────────────────┐
│ Lời chào: "Chào Linh, ngày vui đang đến gần."   [ngày hôm nay] │
├────────────────────────────────┬─────────────────────────────┤
│ Thẻ ĐẾM NGƯỢC                  │ Thẻ "Một gợi ý nhỏ" từ AI     │
│ 75 ngày · 20.02.2027 · địa điểm │ (lấy từ /api/ai/suggestion)  │
├──────────┬──────────┬──────────┴─────────────────────────────┤
│ Tiến độ  │ Khách mời │ Ngân sách đã chi                       │
│ 5 / 14   │ 156 / 240 │ 186 tr / 300 tr  (thanh % đổi màu khi vượt)│
├──────────┴──────────┴────────────────────────────────────────┤
│ Việc sắp tới (5 việc gần hạn)    │ Chi tiêu theo danh mục (donut) │
└──────────────────────────────────────────────────────────────┘
```

- **Khung chung** (BKHNK-62): sidebar xanh rêu bên trái có thẻ "Kế hoạch của chúng mình" (tên cặp đôi, ngày cưới, *Còn N ngày*); thanh trên cùng có breadcrumb và ngày cưới.
- **Mobile**: sidebar thành thanh điều hướng dưới đáy (Tổng quan, Công việc, Khách mời, Khác); các thẻ xếp thành 1 cột.
- **Chưa có kế hoạch**: mọi trang `/app/*` chuyển về `/khoi-tao` để tạo kế hoạch trước (AC01: mỗi tài khoản 1 kế hoạch).
- **Đếm ngược**: tính theo ngày, không theo giờ; đã qua ngày cưới thì hiện 0 (AC02).

## 6. Quyết định chốt

1. Chatbot có **2 điểm vào** (widget + trang riêng) dùng chung 1 component.
2. Gợi ý nhanh cố định 3 câu ở bản MVP; nội dung câu do BA (TV4) duyệt.
3. Câu trả lời hiển thị dạng **markdown** để AI trình bày được bảng ngân sách.
4. Lỗi AI **không làm mất câu hỏi**, luôn có nút Thử lại (theo BKHNK-182, BKHNK-185).
5. Thẻ đếm ngược và tiến độ đặt **đầu trang** Tổng quan; ngân sách và khách mời ngay bên dưới.
