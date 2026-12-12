import type {
  ApplicationStatus,
  EmploymentType,
  JobStatus,
  ParticipantRole,
  PayUnit,
  TransactionStatus,
} from "@/lib/supabase/enums";

export type DemoVerificationLabel =
  | "demo_pending"
  | "demo_reviewed"
  | "demo_unverified";

export interface DemoUserAccount {
  id: string;
  fullName: string;
  displayName: string;
  activeRole: ParticipantRole;
  privatePhone: string;
  privateEmail: string;
  demoVerificationStatus: DemoVerificationLabel;
}

export interface DemoExperienceItem {
  id: string;
  roleTitle: string;
  storeName: string;
  period: string;
  summary: string;
}

export interface DemoWorkerProfile {
  userId: string;
  fullName: string;
  displayName: string;
  headline: string;
  bio: string;
  isStudent: boolean;
  schoolOrDistrict: string;
  availabilitySummary: string;
  skills: string[];
  experiences: DemoExperienceItem[];
  demoVerificationStatus: DemoVerificationLabel;
}

export interface DemoBusiness {
  id: string;
  ownerId: string;
  brandName: string;
  businessType: string;
  city: string;
  demoVerificationStatus: DemoVerificationLabel;
  shortDescription: string;
}

export interface DemoChannel {
  id: string;
  businessId: string;
  name: string;
  storeAddress: string;
  district: string;
  city: string;
  description: string;
  isActive: boolean;
}

export interface DemoJob {
  id: string;
  channelId: string;
  title: string;
  roleType: string;
  description: string;
  requirements: string[];
  employmentType: EmploymentType;
  payRateAmount: number;
  payRateCurrency: "VND";
  payUnit: PayUnit;
  scheduleSummary: string;
  workLocation: string;
  slotsAvailable: number;
  status: JobStatus;
  publishedAt: string;
}

export interface DemoApplication {
  id: string;
  jobId: string;
  workerId: string;
  workerName: string;
  workerHeadline: string;
  coverNote: string;
  availabilityNote: string;
  status: ApplicationStatus;
  agreedPayRateAmount: number | null;
  agreedPayRateCurrency: "VND" | null;
  agreedPayUnit: PayUnit | null;
  agreedScheduleSummary: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface DemoWorkTransaction {
  id: string;
  applicationId: string;
  jobId: string;
  channelId: string;
  businessId: string;
  workerId: string;
  workerName: string;
  employerId: string;
  employerBrandName: string;
  agreedJobTitle: string;
  agreedPayRateAmount: number;
  agreedPayRateCurrency: "VND";
  agreedPayUnit: PayUnit;
  agreedScheduleSummary: string;
  agreedWorkLocation: string;
  status: TransactionStatus;
  startedAt: string;
  workerCompletedConfirmedAt: string | null;
  employerCompletedConfirmedAt: string | null;
  completedAt: string | null;
}

export interface DemoFeedback {
  id: string;
  transactionId: string;
  authorId: string;
  authorName: string;
  recipientId: string;
  authorRole: ParticipantRole;
  workCompletedAsAgreed: boolean;
  communicationClear: boolean;
  wouldWorkAgain: boolean;
  comment: string;
  createdAt: string;
}

export interface MarketplaceDemoState {
  account: DemoUserAccount;
  workerProfiles: DemoWorkerProfile[];
  businesses: DemoBusiness[];
  channels: DemoChannel[];
  jobs: DemoJob[];
  applications: DemoApplication[];
  transactions: DemoWorkTransaction[];
  feedbacks: DemoFeedback[];
}

export const DEMO_USER_ID = "demo-user-01";
export const DEMO_OWNED_BUSINESS_ID = "biz-moc-01";

export const INITIAL_DEMO_STATE: MarketplaceDemoState = {
  account: {
    id: DEMO_USER_ID,
    fullName: "Nguyễn Minh Anh",
    displayName: "Minh Anh",
    activeRole: "worker",
    privatePhone: "0908 123 456",
    privateEmail: "minhanh.demo@example.invalid",
    demoVerificationStatus: "demo_unverified",
  },
  workerProfiles: [
    {
      userId: DEMO_USER_ID,
      fullName: "Nguyễn Minh Anh",
      displayName: "Minh Anh",
      headline: "Sinh viên năm 3 · Pha chế & Phục vụ ca linh hoạt",
      bio: "Sinh viên ngành Quản trị Kinh doanh tại TP.HCM, tìm kiếm việc làm thêm ổn định trong ngành F&B. Quen với nhịp độ phục vụ giờ cao điểm, thao tác máy POS và giữ vệ sinh quầy pha chế gọn gàng.",
      isStudent: true,
      schoolOrDistrict: "Quận 3, TP. Hồ Chí Minh",
      availabilitySummary:
        "Thứ 2 – Thứ 6 (17:30–22:30) và cả ngày Thứ 7, Chủ nhật",
      skills: [
        "Pha chế trà sữa & trà trái cây",
        "Vận hành POS",
        "Phục vụ bàn",
        "Giao tiếp tiếng Anh cơ bản",
      ],
      experiences: [
        {
          id: "exp-1",
          roleTitle: "Nhân viên Pha chế Bán thời gian",
          storeName: "Trà Lá & Cà Phê Phố (TP.HCM)",
          period: "03/2026 – 09/2026",
          summary:
            "Chuẩn bị nguyên liệu đầu ca, pha chế theo định lượng chuẩn và kiểm kê cuối ngày cùng quản lý ca.",
        },
        {
          id: "exp-2",
          roleTitle: "Phục vụ bàn Thời vụ",
          storeName: "Bistro Sân Vườn Quận 1",
          period: "09/2025 – 02/2026",
          summary:
            "Đón khách, ghi nhận order trên tablet và hỗ trợ dọn bàn trong khung giờ trưa.",
        },
      ],
      demoVerificationStatus: "demo_unverified",
    },
    {
      userId: "demo-worker-02",
      fullName: "Trần Quốc Bảo",
      displayName: "Quốc Bảo",
      headline: "Barista Espresso · 1 năm kinh nghiệm quầy máy",
      bio: "Thành thạo chiết xuất espresso, đánh sữa cơ bản và vệ sinh máy cuối ca. Ưu tiên các quán cà phê chuyên tâm tại khu vực trung tâm.",
      isStudent: false,
      schoolOrDistrict: "Quận Bình Thạnh, TP. Hồ Chí Minh",
      availabilitySummary: "Ca sáng 06:30–14:00 các ngày trong tuần",
      skills: ["Espresso & Latte Art cơ bản", "Kiểm soát nguyên liệu", "Thu ngân"],
      experiences: [
        {
          id: "exp-b1",
          roleTitle: "Barista Ca Sáng",
          storeName: "Xưởng Cà Phê Đá",
          period: "01/2026 – 10/2026",
          summary: "Phụ trách quầy pha chế chính 120–150 ly mỗi buổi sáng.",
        },
      ],
      demoVerificationStatus: "demo_pending",
    },
    {
      userId: "demo-worker-03",
      fullName: "Lê Thảo Vy",
      displayName: "Thảo Vy",
      headline: "Sinh viên Du lịch · Thu ngân & Điều phối đơn mang đi",
      bio: "Cẩn thận với tiền mặt và đối soát đơn giao hàng. Có chứng nhận tập huấn an toàn thực phẩm.",
      isStudent: true,
      schoolOrDistrict: "Quận Phú Nhuận, TP. Hồ Chí Minh",
      availabilitySummary: "Ca chiều & tối từ Thứ 3 đến Chủ nhật",
      skills: ["Thu ngân & đối soát app", "Đóng gói đơn hàng", "Chăm sóc khách hàng"],
      experiences: [
        {
          id: "exp-v1",
          roleTitle: "Thu ngân Quầy bánh",
          storeName: "Tiệm Bánh Ngọt Mùa Thu",
          period: "04/2026 – 10/2026",
          summary: "Thanh toán, đóng hộp quà và kiểm tra hạn sử dụng hàng trưng bày.",
        },
      ],
      demoVerificationStatus: "demo_reviewed",
    },
  ],
  businesses: [
    {
      id: DEMO_OWNED_BUSINESS_ID,
      ownerId: DEMO_USER_ID,
      brandName: "Tiệm Trà & Bánh Mì Mộc",
      businessType: "Trà & Bánh thủ công",
      city: "TP. Hồ Chí Minh",
      demoVerificationStatus: "demo_pending",
      shortDescription:
        "Chuỗi cửa hàng trà ủ lạnh và bánh mì nóng phục vụ dân văn phòng và sinh viên tại Quận 3 và Phú Nhuận.",
    },
    {
      id: "biz-hem-02",
      ownerId: "demo-owner-02",
      brandName: "Cà Phê Hẻm Sài Gòn",
      businessType: "Cà phê đặc sản",
      city: "TP. Hồ Chí Minh",
      demoVerificationStatus: "demo_reviewed",
      shortDescription:
        "Quán cà phê rang xay tại chỗ chú trọng sự ổn định ca làm việc và minh bạch thù lao theo giờ.",
    },
    {
      id: "biz-pho-03",
      ownerId: "demo-owner-03",
      brandName: "Bếp Phở An Nam",
      businessType: "Nhà hàng / Bếp ăn",
      city: "TP. Hồ Chí Minh",
      demoVerificationStatus: "demo_reviewed",
      shortDescription:
        "Mô hình bếp mở phục vụ món Việt truyền thống với quy trình phân ca rõ ràng cho phụ bếp bán thời gian.",
    },
    {
      id: "biz-bosua-04",
      ownerId: "demo-owner-04",
      brandName: "Tiệm Bánh Bơ Sữa Hà Nội",
      businessType: "Tiệm bánh & Đồ uống",
      city: "Hà Nội",
      demoVerificationStatus: "demo_pending",
      shortDescription:
        "Tiệm bánh nướng tươi mỗi sáng tại quận Hai Bà Trưng, ưu tiên sinh viên làm việc theo khung giờ học.",
    },
    {
      id: "biz-laxanh-05",
      ownerId: "demo-owner-05",
      brandName: "Trà Sữa Lá Xanh",
      businessType: "Trà sữa & Trà trái cây",
      city: "Hà Nội",
      demoVerificationStatus: "demo_unverified",
      shortDescription:
        "Thương hiệu trà nguyên lá khu vực Cầu Giấy tuyển nhân sự hỗ trợ ca tối và dịp cuối tuần.",
    },
    {
      id: "biz-buipho-06",
      ownerId: "demo-owner-06",
      brandName: "Quán Cơm Tấm Bụi Phố",
      businessType: "Quán ăn nhanh",
      city: "Đà Nẵng",
      demoVerificationStatus: "demo_reviewed",
      shortDescription:
        "Cửa hàng cơm tấm truyền thống khu vực Hải Châu với ca trưa cố định và phụ cấp bữa ăn.",
    },
  ],
  channels: [
    {
      id: "ch-moc-q3",
      businessId: DEMO_OWNED_BUSINESS_ID,
      name: "Mộc — Chi nhánh Võ Văn Tần",
      storeAddress: "142 Võ Văn Tần, Phường Võ Thị Sáu",
      district: "Quận 3",
      city: "TP. Hồ Chí Minh",
      description:
        "Cửa hàng chính gần các trường đại học, phục vụ mang đi và ngồi lại từ 06:30 đến 22:00.",
      isActive: true,
    },
    {
      id: "ch-moc-pn",
      businessId: DEMO_OWNED_BUSINESS_ID,
      name: "Mộc — Chi nhánh Phan Xích Long",
      storeAddress: "88 Phan Xích Long, Phường 2",
      district: "Quận Phú Nhuận",
      city: "TP. Hồ Chí Minh",
      description:
        "Điểm bán tập trung khung giờ sáng và tối với quy mô 6 nhân sự mỗi ca.",
      isActive: true,
    },
    {
      id: "ch-hem-q1",
      businessId: "biz-hem-02",
      name: "Cà Phê Hẻm — Nguyễn Thị Minh Khai",
      storeAddress: "45/6 Nguyễn Thị Minh Khai, Bến Nghé",
      district: "Quận 1",
      city: "TP. Hồ Chí Minh",
      description: "Quầy bar 2 group máy espresso, không gian yên tĩnh 40 chỗ ngồi.",
      isActive: true,
    },
    {
      id: "ch-pho-td",
      businessId: "biz-pho-03",
      name: "Bếp Phở An Nam — Thảo Điền",
      storeAddress: "21 Xuân Thủy, Thảo Điền",
      district: "TP. Thủ Đức",
      city: "TP. Hồ Chí Minh",
      description: "Khu bếp sạch sẽ, có khu vực thay đồ và bữa ăn giữa ca.",
      isActive: true,
    },
    {
      id: "ch-bosua-hbt",
      businessId: "biz-bosua-04",
      name: "Bơ Sữa — Phố Huế",
      storeAddress: "118 Phố Huế",
      district: "Quận Hai Bà Trưng",
      city: "Hà Nội",
      description: "Quầy trưng bày bánh nướng và đồ uống mang đi.",
      isActive: true,
    },
    {
      id: "ch-laxanh-cg",
      businessId: "biz-laxanh-05",
      name: "Lá Xanh — Xuân Thủy",
      storeAddress: "64 Xuân Thủy, Dịch Vọng Hậu",
      district: "Quận Cầu Giấy",
      city: "Hà Nội",
      description: "Cửa hàng gần khu sinh viên, lượng khách tập trung buổi tối.",
      isActive: true,
    },
    {
      id: "ch-buipho-hc",
      businessId: "biz-buipho-06",
      name: "Bụi Phố — Trần Phú",
      storeAddress: "210 Trần Phú, Phước Ninh",
      district: "Quận Hải Châu",
      city: "Đà Nẵng",
      description: "Quán phục vụ tại chỗ và giao hàng khu vực trung tâm Đà Nẵng.",
      isActive: true,
    },
  ],
  jobs: [
    {
      id: "job-hem-barista",
      channelId: "ch-hem-q1",
      title: "Nhân viên Pha chế (Barista) Ca Sáng",
      roleType: "Pha chế / Barista",
      description:
        "Chuẩn bị quầy bar trước giờ mở cửa, pha chế cà phê máy và trà trái cây theo công thức tiêu chuẩn. Giữ khu vực làm việc sạch sẽ và bàn giao nguyên liệu cho ca chiều.",
      requirements: [
        "Đã từng thao tác máy pha cà phê hoặc sẵn sàng học việc 3 buổi có lương",
        "Đúng giờ, trung thực trong kiểm kê nguyên liệu",
        "Làm tối thiểu 4 buổi sáng/tuần",
      ],
      employmentType: "part_time",
      payRateAmount: 36000,
      payRateCurrency: "VND",
      payUnit: "hourly",
      scheduleSummary: "Thứ 2 – Thứ 6 · 06:30 – 11:30",
      workLocation: "45/6 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh",
      slotsAvailable: 2,
      status: "open",
      publishedAt: "2026-12-03T08:00:00Z",
    },
    {
      id: "job-hem-server",
      channelId: "ch-hem-q1",
      title: "Phục vụ bàn & Thu ngân Cuối tuần",
      roleType: "Phục vụ & Thu ngân",
      description:
        "Tiếp đón khách tại bàn, tư vấn đồ uống, nhận thanh toán qua POS và hỗ trợ điều phối đơn mang đi trong khung giờ cao điểm Thứ 7 – Chủ nhật.",
      requirements: [
        "Giao tiếp thân thiện, rõ ràng",
        "Có thể làm cố định Thứ 7 và Chủ nhật",
        "Ưu tiên sinh viên đang học tại khu vực Quận 1, Quận 3",
      ],
      employmentType: "shift",
      payRateAmount: 260000,
      payRateCurrency: "VND",
      payUnit: "shift",
      scheduleSummary: "Thứ 7 – Chủ nhật · 17:00 – 22:30",
      workLocation: "45/6 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh",
      slotsAvailable: 2,
      status: "open",
      publishedAt: "2026-12-04T09:30:00Z",
    },
    {
      id: "job-pho-prep",
      channelId: "ch-pho-td",
      title: "Phụ bếp Sơ chế Ca Chiều",
      roleType: "Phụ bếp",
      description:
        "Rửa và sơ chế rau thơm, chia phần nguyên liệu theo định lượng bếp và hỗ trợ ra món nhanh trong giờ ăn tối. Không yêu cầu kinh nghiệm bếp trưởng.",
      requirements: [
        "Tuân thủ quy tắc vệ sinh an toàn thực phẩm (đeo găng tay, tạp dề)",
        "Chịu được nhịp độ giờ cao điểm 18:00–19:00",
        "Bao ăn 1 bữa giữa ca tại quán",
      ],
      employmentType: "part_time",
      payRateAmount: 38000,
      payRateCurrency: "VND",
      payUnit: "hourly",
      scheduleSummary: "Thứ 2 – Thứ 7 · 14:00 – 19:00 (đăng ký tối thiểu 4 ngày)",
      workLocation: "21 Xuân Thủy, Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh",
      slotsAvailable: 3,
      status: "open",
      publishedAt: "2026-12-02T10:15:00Z",
    },
    {
      id: "job-bosua-counter",
      channelId: "ch-bosua-hbt",
      title: "Nhân viên Đứng quầy & Đóng gói Bánh",
      roleType: "Bán hàng quầy bánh",
      description:
        "Sắp xếp khay bánh mới ra lò, tư vấn sản phẩm cho khách mua mang về và đóng gói đơn đặt trước. Lịch làm việc linh hoạt theo tuần để phù hợp lịch học.",
      requirements: [
        "Tỉ mỉ, giữ ngoại hình và quầy kệ gọn gàng",
        "Đăng ký lịch trước Chủ nhật hàng tuần",
      ],
      employmentType: "part_time",
      payRateAmount: 32000,
      payRateCurrency: "VND",
      payUnit: "hourly",
      scheduleSummary: "Linh hoạt ca 4–5 giờ (Sáng hoặc Chiều)",
      workLocation: "118 Phố Huế, Hai Bà Trưng, Hà Nội",
      slotsAvailable: 2,
      status: "open",
      publishedAt: "2026-12-04T04:00:00Z",
    },
    {
      id: "job-laxanh-seasonal",
      channelId: "ch-laxanh-cg",
      title: "Nhân viên Phục vụ Thời vụ Cuối năm",
      roleType: "Phục vụ / Pha chế hỗ trợ",
      description:
        "Hỗ trợ tiếp nhận đơn hàng tại quầy, dán tem ly và giao nhận cho tài xế trong đợt cao điểm cuối năm từ 10/12 đến 15/01.",
      requirements: [
        "Nhanh nhẹn, phối hợp nhóm tốt",
        "Có thể làm ca tối 18:00 – 23:00",
      ],
      employmentType: "seasonal",
      payRateAmount: 300000,
      payRateCurrency: "VND",
      payUnit: "shift",
      scheduleSummary: "Ca tối 18:00 – 23:00 · Từ 10/12 đến 15/01",
      workLocation: "64 Xuân Thủy, Cầu Giấy, Hà Nội",
      slotsAvailable: 4,
      status: "open",
      publishedAt: "2026-12-05T02:00:00Z",
    },
    {
      id: "job-buipho-cashier",
      channelId: "ch-buipho-hc",
      title: "Thu ngân & Điều phối Đơn Mang đi",
      roleType: "Thu ngân",
      description:
        "Nhận thanh toán tại quầy, kiểm tra đủ món trước khi bàn giao cho tài xế giao hàng và tổng kết doanh thu cuối ca trưa.",
      requirements: [
        "Cẩn thận với số liệu và tiền mặt",
        "Làm cố định khung giờ trưa 10:30 – 14:30",
      ],
      employmentType: "shift",
      payRateAmount: 34000,
      payRateCurrency: "VND",
      payUnit: "hourly",
      scheduleSummary: "Hằng ngày · 10:30 – 14:30 (nghỉ 1 ngày/tuần)",
      workLocation: "210 Trần Phú, Hải Châu, Đà Nẵng",
      slotsAvailable: 1,
      status: "open",
      publishedAt: "2026-12-01T11:00:00Z",
    },
    {
      id: "job-moc-counter",
      channelId: "ch-moc-q3",
      title: "Nhân viên Quầy Trà & Bánh Mì Ca Tối",
      roleType: "Pha chế & Bán hàng",
      description:
        "Pha trà ủ lạnh theo định lượng, làm nóng bánh mì và phục vụ khách tại quầy Võ Văn Tần. Đào tạo bài bản 2 buổi đầu tiên với mức lương thử việc đầy đủ.",
      requirements: [
        "Phù hợp sinh viên làm tối 17:30 – 22:00",
        "Giữ vệ sinh khu vực thực phẩm",
      ],
      employmentType: "part_time",
      payRateAmount: 35000,
      payRateCurrency: "VND",
      payUnit: "hourly",
      scheduleSummary: "Thứ 2 – Thứ 6 · 17:30 – 22:00",
      workLocation: "142 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh",
      slotsAvailable: 2,
      status: "open",
      publishedAt: "2026-12-03T12:00:00Z",
    },
  ],
  applications: [
    {
      id: "app-demo-01",
      jobId: "job-hem-barista",
      workerId: DEMO_USER_ID,
      workerName: "Nguyễn Minh Anh",
      workerHeadline: "Sinh viên năm 3 · Pha chế & Phục vụ ca linh hoạt",
      coverNote:
        "Em đã có 6 tháng kinh nghiệm đứng quầy trà sữa & cà phê và có thể đi làm từ 06:30 các ngày Thứ 3, 5, 6.",
      availabilityNote: "Sáng Thứ 3, Thứ 5, Thứ 6 và cuối tuần",
      status: "pending",
      agreedPayRateAmount: null,
      agreedPayRateCurrency: null,
      agreedPayUnit: null,
      agreedScheduleSummary: null,
      createdAt: "2026-12-04T14:20:00Z",
      decidedAt: null,
    },
    {
      id: "app-moc-incoming-01",
      jobId: "job-moc-counter",
      workerId: "demo-worker-02",
      workerName: "Trần Quốc Bảo",
      workerHeadline: "Barista Espresso · 1 năm kinh nghiệm quầy máy",
      coverNote:
        "Tôi từng làm quầy đồ uống hơn 1 năm, nắm chắc thao tác vệ sinh thiết bị và cân định lượng.",
      availabilityNote: "Có thể nhận tăng cường ca tối Thứ 2, 4, 6",
      status: "shortlisted",
      agreedPayRateAmount: null,
      agreedPayRateCurrency: null,
      agreedPayUnit: null,
      agreedScheduleSummary: null,
      createdAt: "2026-12-04T09:10:00Z",
      decidedAt: null,
    },
    {
      id: "app-moc-incoming-02",
      jobId: "job-moc-counter",
      workerId: "demo-worker-03",
      workerName: "Lê Thảo Vy",
      workerHeadline: "Sinh viên Du lịch · Thu ngân & Điều phối đơn mang đi",
      coverNote:
        "Em ở gần Quận 3, đã có chứng nhận an toàn thực phẩm và quen thao tác máy POS.",
      availabilityNote: "Thứ 3 – Chủ nhật từ 17:30 đến 22:00",
      status: "pending",
      agreedPayRateAmount: null,
      agreedPayRateCurrency: null,
      agreedPayUnit: null,
      agreedScheduleSummary: null,
      createdAt: "2026-12-05T07:45:00Z",
      decidedAt: null,
    },
  ],
  transactions: [
    {
      id: "tx-demo-completed-01",
      applicationId: "app-hist-01",
      jobId: "job-hem-server",
      channelId: "ch-hem-q1",
      businessId: "biz-hem-02",
      workerId: DEMO_USER_ID,
      workerName: "Nguyễn Minh Anh",
      employerId: "demo-owner-02",
      employerBrandName: "Cà Phê Hẻm Sài Gòn",
      agreedJobTitle: "Phục vụ bàn Cuối tuần (Đợt mẫu tháng 11)",
      agreedPayRateAmount: 260000,
      agreedPayRateCurrency: "VND",
      agreedPayUnit: "shift",
      agreedScheduleSummary: "Thứ 7 – Chủ nhật · 17:00 – 22:30",
      agreedWorkLocation: "45/6 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh",
      status: "completed",
      startedAt: "2026-11-08T10:00:00Z",
      workerCompletedConfirmedAt: "2026-11-30T16:00:00Z",
      employerCompletedConfirmedAt: "2026-11-30T17:15:00Z",
      completedAt: "2026-11-30T17:15:00Z",
    },
  ],
  feedbacks: [
    {
      id: "fb-demo-01",
      transactionId: "tx-demo-completed-01",
      authorId: "demo-owner-02",
      authorName: "Cà Phê Hẻm Sài Gòn (Quản lý ca)",
      recipientId: DEMO_USER_ID,
      authorRole: "employer",
      workCompletedAsAgreed: true,
      communicationClear: true,
      wouldWorkAgain: true,
      comment:
        "Đi làm đúng giờ trong suốt 4 tuần cuối tuần, thao tác POS chính xác và bàn giao tiền mặt cuối ca đầy đủ.",
      createdAt: "2026-12-01T09:00:00Z",
    },
  ],
};
