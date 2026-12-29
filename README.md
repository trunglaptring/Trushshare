# F&B Workforce Marketplace

A two-sided recruitment marketplace connecting F&B businesses and store recruitment channels with student and part-time workers.

The platform focuses on verified identity and business records, store-level recruitment channels, immutable agreed work terms, bilateral factual feedback (with **no** public rankings or trust scores), and neutral dispute administration.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, `src/` directory)
- **Language**: TypeScript (strict mode + `noUncheckedIndexedAccess`)
- **Styling**: Tailwind CSS v4
- **Backend & Auth**: Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Supabase Storage
- **Validation & Forms**: Zod, React Hook Form (`@hookform/resolvers`)

---

## Folder Structure

```text
├── docs/
│   └── database-architecture.md     # Database schema, constraints, indexes, and RLS proposal
├── supabase/
│   ├── migrations/
│   │   ├── 20261205000001_initial_schema.sql
│   │   ├── 20261205000002_security_and_state_hardening.sql
│   │   └── 20261205000003_storage_buckets_and_rls.sql
│   └── tests/
│       └── security_and_state_tests.sql
├── src/
│   ├── app/                         # Next.js App Router layouts, pages, and global styles
│   ├── components/
│   │   ├── layout/                  # AppHeader, AppFooter, PageContainer
│   │   └── ui/                      # Design system primitives (Button, Badge, Card, Input, etc.)
│   ├── lib/
│   │   ├── env.ts                   # Zod-validated public environment configuration
│   │   ├── utils.ts                 # Shared pure utilities
│   │   └── supabase/                # Browser, Server, Middleware/Proxy clients & DB types
│   ├── modules/                     # Modular monolith domain boundaries
│   │   ├── admin/
│   │   ├── applications/
│   │   ├── auth/
│   │   ├── businesses/
│   │   ├── channels/
│   │   ├── disputes/
│   │   ├── feedback/
│   │   ├── jobs/
│   │   ├── profiles/
│   │   └── transactions/
│   └── proxy.ts                     # Request proxy refreshing Supabase Auth cookies
├── .env.example                     # Required environment variable template
├── AGENTS.md                        # Project engineering, security, and business rules
└── package.json
```

---

## Development Instructions

### 1. Prerequisites

- Node.js >= 20 (tested with Node v26.14.0)
- npm >= 10
- A Supabase project (PostgreSQL + Auth + Storage)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and supply your Supabase project values:

```bash
cp .env.example .env.local
```

Required variables in `.env.local`:

- `NEXT_PUBLIC_APP_URL` (e.g. `http://localhost:3000`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> Never commit `.env.local` or real credentials, and never expose `SUPABASE_SERVICE_ROLE_KEY` to client code or `NEXT_PUBLIC_*` variables.

### 4. Review & Apply Database Migration

1. Review the proposed schema, hardening migrations, and RLS policies in [docs/database-architecture.md](docs/database-architecture.md) and `supabase/migrations/`.
2. Link your Supabase project and push migrations:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
3. Run the transactional security & state-machine SQL test suite (rolls back cleanly):
   ```bash
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/security_and_state_tests.sql
   ```
4. Regenerate strict TypeScript database types:
   ```bash
   npx supabase gen types typescript --project-id <your-project-ref> > src/lib/supabase/types.ts
   ```
5. Verify the two **private** Storage buckets (`dispute-evidence`, `verification-documents`) provisioned by `20261205000003_storage_buckets_and_rls.sql` in the Supabase Dashboard.

### 5. Run Local Checks & Dev Server

```bash
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm run lint        # ESLint
npm run build       # Production Next.js build
npm run dev         # Start local development server
```

---

## Governance & Architecture Rules

All contributions must follow [AGENTS.md](AGENTS.md), including:

- Server Components by default; Client Components only for interactive UI.
- Database queries isolated inside `src/modules/*` (never inside UI components).
- Zod validation for all external inputs.
- RLS enabled on all user-related tables; private contact info and dispute evidence gated by default.
- No public user rankings or trust scores.

### Marketplace thông tin tuyển dụng F&B

Giao diện không hiển thị trạng thái xác minh hồ sơ cá nhân hoặc doanh nghiệp. Ứng dụng chỉ sử dụng dữ liệu Supabase. Khi chưa cấu hình Supabase, trang chủ báo chưa kết nối nguồn tin. Biểu mẫu tài khoản tạm khóa nút gửi. Ứng dụng không tạo tin giả để lấp chỗ trống.

Trang chủ hỗ trợ tìm kiếm tiếng Việt có hoặc không dấu, kết hợp khu vực, mức lương, hình thức và nhãn tuyển gấp. Mỗi lượt hiển thị thêm tối đa 12 tin từ dữ liệu đã tải. Bộ lọc và số tin đã mở được giữ trong bộ nhớ khi chuyển trang trong ứng dụng. Tải lại toàn trang sẽ đặt lại bộ lọc. Số tin lấy được vẫn phụ thuộc giới hạn trả về của Supabase.

Truy cập `/register?role=employer` để chọn sẵn vai trò chủ quán. Các trang yêu cầu đăng nhập giữ đường dẫn quay lại sau xác thực. Khi đổi phiên, ứng dụng xóa dữ liệu tài khoản cũ khỏi bộ nhớ và thông báo cho những tab hỗ trợ BroadcastChannel. Tab ẩn tạm dừng kiểm tra tin quảng bá và số dư đang chờ thanh toán.

Chạy `node --test tests/*.test.mjs` trên Node 22.15 trở lên hoặc Node 24 để kiểm tra tìm kiếm, phiên, truy vấn, chuyển hướng và SePay tại máy. Các bài kiểm thử sử dụng dữ liệu cô lập. Để kiểm tra RLS và giao dịch thật, dùng dự án Supabase kiểm thử và các tệp SQL trong `supabase/tests/`.

Ảnh trang chủ từ Pexels gồm [nhân viên quán cà phê](https://www.pexels.com/photo/6205605/) và [pha cà phê](https://www.pexels.com/photo/302899/).

Mở `/applications#transactions` để xem giao dịch của tài khoản hiện tại. Nhãn tranh chấp dựa trên trạng thái giao dịch, không công khai hồ sơ hay bằng chứng.

### Đánh giá doanh nghiệp

Trong Hồ sơ ứng viên, chọn **Đánh giá doanh nghiệp** rồi tìm ca đã hoàn thành trong lịch sử giao dịch. Người làm có thể gửi một nhận xét từ 5 đến 1.000 ký tự cho doanh nghiệp của ca đó. Hệ thống xác định người nhận theo giao dịch, kể cả khi tài khoản có cả hai vai trò. Khách chưa đăng nhập có thể xem nhận xét và tiêu chí từ giao dịch hoàn thành trên thẻ tin, trang chi tiết tin và hồ sơ người làm. Hàm public_reviews phân trang theo doanh nghiệp của giao dịch hoặc hồ sơ người làm, ẩn tên tác giả và lọc một số định dạng email, số điện thoại, liên kết. Không nhập thông tin riêng tư vào nhận xét. Nhận xét về doanh nghiệp không xuất hiện trong hồ sơ ứng viên của chủ doanh nghiệp.

### Ví dịch vụ tuyển dụng

Tại **Quản lý cửa hàng → Ví & dịch vụ** (`/business/wallet`), chủ tin có thể nạp VND và mua dịch vụ cho tin đang mở. Đẩy tin lên đầu giá 29.000đ trong 1 giờ, lượt mới nhất đứng trước. Tuyển gấp giá 49.000đ trong 24 giờ, chỉ gắn nhãn. Tạm dừng tin không dừng đồng hồ. Ví dùng chung cho các cửa hàng cùng chủ. Lịch sử hiển thị 15 giao dịch gần nhất.

Áp dụng migration `20261227000001_wallet.sql`. Số dư là tổng bút toán, mua dịch vụ khóa theo người dùng và không cho mua trùng trong thời gian hiệu lực. Thay giá cần cập nhật cả hàm, ràng buộc SQL qua migration và danh mục trong `src/modules/wallet`.

#### Cấu hình SePay

1. Liên kết ngân hàng trên SePay. Tạo webhook tiền vào cho riêng tài khoản đó, POST tới `https://<tên-miền>/api/sepay` truy cập được từ SePay. Chọn HMAC-SHA256 và payload có các trường `id`, `gateway`, `accountNumber`, `transferType`, `transferAmount`, `content`.
2. Đặt biến môi trường máy chủ `SEPAY_BANK` theo gateway, `SEPAY_ACCOUNT` theo accountNumber, `SEPAY_WEBHOOK_SECRET` theo khóa ký và `SUPABASE_SERVICE_ROLE_KEY` của đúng dự án. Tách môi trường thử và thật. Triển khai lại sau khi cấu hình. Không dùng URL Preview yêu cầu đăng nhập Vercel cho webhook.
3. Kiểm tra QR, số tiền, tài khoản và mã TS trước khi mở cho khách. Chữ ký dùng nội dung gốc và thời gian lệch tối đa 300 giây. Đối soát thủ công các giao dịch sai mã, sai tiền hoặc chuyển nhiều lần cho một mã trong lịch sử SePay. Không cộng lại khi webhook gửi lặp.
4. Chạy `node --test tests/sepay.test.mjs` với Node 24+ và `supabase/tests/wallet.sql` trong cơ sở dữ liệu kiểm thử. Kịch bản SQL tự rollback.

[Tài liệu xác thực SePay](https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc) · [Tạo VietQR](https://developer.sepay.vn/vi/tien-ich-khac/tao-qr-code)

### Hiển thị tin tuyển dụng

Tin đang mở trên kênh hoạt động của doanh nghiệp đang chờ duyệt hoặc đã được duyệt hiển thị công khai. Doanh nghiệp đang chờ duyệt chỉ xuất hiện trong danh mục khi có tin đủ điều kiện. Doanh nghiệp bị từ chối không xuất hiện công khai. Người dùng cần đăng nhập để ứng tuyển. Kiểm thử quyền xem và nộp đơn trong `supabase/tests/job_visibility.sql` tự hoàn tác dữ liệu thử.
