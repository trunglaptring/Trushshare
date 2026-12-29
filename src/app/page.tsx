import Image from "next/image";
import Link from "next/link";
import { IconArrowUpRight } from "@tabler/icons-react";
import { PageContainer } from "@/components/layout/page-container";
import { JobBoard } from "@/components/jobs/job-board";
import cafe from "../../public/cafe-team.jpg";
import latte from "../../public/latte.jpg";

export default function HomePage() {
  return (
    <>
      <section className="cafe-hero" aria-labelledby="home-title">
        <div className="cafe-photo">
          <Image
            src={cafe}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 59vw"
            placeholder="blur"
            preload
          />
        </div>
        <PageContainer className="relative">
          <h1 id="home-title" className="font-extrabold tracking-[-0.045em]">
            Tìm việc F&amp;B<br />
            <span className="text-accent">hợp lịch của bạn</span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-ink-secondary sm:text-lg">
            Xem lịch làm và mức lương trước khi ứng tuyển.
          </p>
        </PageContainer>
      </section>

      <PageContainer className="relative pb-10">
        <JobBoard />
        <aside className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4 overflow-hidden rounded-2xl bg-[#f6eee8] max-sm:p-5 sm:pr-7">
          <Image src={latte} alt="" className="hidden h-32 w-48 object-cover sm:block" sizes="192px" />
          <div className="min-w-0 flex-1 basis-56 sm:py-5">
            <h2 className="text-lg font-bold tracking-tight">Quán của bạn cần thêm người?</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-secondary">Đăng ca làm và theo dõi ứng viên của từng chi nhánh.</p>
          </div>
          <Link href="/business" prefetch={false} className="inline-flex items-center gap-1.5 py-2 text-sm font-bold text-accent hover:underline max-md:ml-0">
            Dành cho chủ quán <IconArrowUpRight size={18} aria-hidden />
          </Link>
        </aside>
      </PageContainer>
    </>
  );
}
