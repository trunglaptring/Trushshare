"use server";

import { createServerClient } from "@supabase/ssr";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";
import type { ParticipantRole } from "@/lib/supabase/enums";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import { sanitizeRedirectPath } from "@/modules/auth/redirect";
import { mapSupabaseAuthError } from "@/modules/auth/errors";
import {
  ACTIVE_ROLE_COOKIE,
  ensureAuthenticatedProfile,
  REMEMBER_ME_COOKIE,
} from "@/modules/auth/profile-sync";

export interface AuthActionResult {
  ok: boolean;
  message: string;
  requiresEmailConfirmation?: boolean;
  redirectTo?: string;
}

const loginInputSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập địa chỉ email.")
    .email("Địa chỉ email không đúng định dạng."),
  password: z
    .string()
    .min(1, "Vui lòng nhập mật khẩu.")
    .max(72, "Mật khẩu tối đa 72 ký tự."),
  rememberMe: z.boolean().default(true),
  next: z.string().optional(),
});

const registerInputSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Họ và tên cần có tối thiểu 2 ký tự.")
      .max(120, "Họ và tên tối đa 120 ký tự."),
    email: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập địa chỉ email.")
      .email("Địa chỉ email không đúng định dạng."),
    password: z
      .string()
      .min(8, "Mật khẩu cần tối thiểu 8 ký tự.")
      .max(72, "Mật khẩu tối đa 72 ký tự.")
      .regex(/[A-Za-z]/, "Mật khẩu cần chứa ít nhất một chữ cái.")
      .regex(/[0-9]/, "Mật khẩu cần chứa ít nhất một chữ số."),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu."),
    initialRole: z.enum(["worker", "employer"]),
    next: z.string().optional(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "Bạn cần đồng ý với điều khoản sử dụng trước khi đăng ký.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp.",
  });

const forgotPasswordInputSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập địa chỉ email đã đăng ký.")
    .email("Địa chỉ email không đúng định dạng."),
});

const resetPasswordInputSchema = z
  .object({
    password: z
      .string()
      .min(8, "Mật khẩu mới cần tối thiểu 8 ký tự.")
      .max(72, "Mật khẩu tối đa 72 ký tự.")
      .regex(/[A-Za-z]/, "Mật khẩu mới cần chứa ít nhất một chữ cái.")
      .regex(/[0-9]/, "Mật khẩu mới cần chứa ít nhất một chữ số."),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu mới."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp.",
  });

async function resolveAppOrigin(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/$/, "");
  }

  const host =
    headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "https";
  if (host) {
    const scheme = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : proto;
    return `${scheme}://${host}`;
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercelHost) {
    return `https://${vercelHost.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  }

  return getPublicEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
}

async function createLoginServerClient(rememberMe: boolean) {
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
    getPublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            if (!rememberMe && value) {
              const sessionOnlyOptions = { ...options };
              delete sessionOnlyOptions.maxAge;
              delete sessionOnlyOptions.expires;
              cookieStore.set(name, value, sessionOnlyOptions);
            } else {
              cookieStore.set(name, value, options);
            }
          });
        },
      },
    },
  );
}

export async function signInAction(
  rawInput: z.input<typeof loginInputSchema>,
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Hệ thống chưa được cấu hình kết nối Supabase (thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local).",
    };
  }

  const parsed = loginInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Thông tin đăng nhập chưa hợp lệ.",
    };
  }

  const { email, password, rememberMe, next } = parsed.data;
  const cookieStore = await cookies();

  cookieStore.set(REMEMBER_ME_COOKIE, rememberMe ? "1" : "0", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });

  const supabase = await createLoginServerClient(rememberMe);
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      message: mapSupabaseAuthError(error),
    };
  }

  await ensureAuthenticatedProfile(supabase, data.user);

  const metaRole =
    data.user.user_metadata?.initial_role === "employer"
      ? "employer"
      : "worker";
  if (!cookieStore.get(ACTIVE_ROLE_COOKIE)?.value) {
    cookieStore.set(ACTIVE_ROLE_COOKIE, metaRole, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  revalidatePath("/", "layout");

  const defaultDest = metaRole === "employer" ? "/business" : "/";
  return {
    ok: true,
    message: "Đăng nhập thành công.",
    redirectTo: sanitizeRedirectPath(next, defaultDest),
  };
}

export async function signUpAction(
  rawInput: z.input<typeof registerInputSchema>,
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Hệ thống chưa được cấu hình kết nối Supabase (thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local).",
    };
  }

  const parsed = registerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Thông tin đăng ký chưa hợp lệ.",
    };
  }

  const { fullName, email, password, initialRole } = parsed.data;
  const origin = await resolveAppOrigin();
  const supabase = await createSupabaseServerClient();

  const callbackNext = sanitizeRedirectPath(
    parsed.data.next,
    initialRole === "employer" ? "/business" : "/",
  );
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(callbackNext)}`,
      data: {
        full_name: fullName,
        initial_role: initialRole,
      },
    },
  });

  if (error) {
    return {
      ok: false,
      message: mapSupabaseAuthError(error),
    };
  }

  // Supabase returns an empty identities array when email enumeration protection
  // is enabled and the email already exists.
  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return {
      ok: false,
      message:
        "Địa chỉ email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng tính năng quên mật khẩu.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ROLE_COOKIE, initialRole, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });

  if (data.session && data.user) {
    await ensureAuthenticatedProfile(supabase, data.user, fullName);
    revalidatePath("/", "layout");
    return {
      ok: true,
      requiresEmailConfirmation: false,
      message: "Đăng ký tài khoản thành công.",
      redirectTo: callbackNext,
    };
  }

  return {
    ok: true,
    requiresEmailConfirmation: true,
    message:
      "Đăng ký thành công! Chúng tôi đã gửi email xác nhận tới hộp thư của bạn. Vui lòng nhấn vào liên kết trong email để kích hoạt tài khoản.",
  };
}

export async function requestPasswordResetAction(
  rawInput: z.input<typeof forgotPasswordInputSchema>,
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Hệ thống chưa được cấu hình kết nối Supabase trong .env.local.",
    };
  }

  const parsed = forgotPasswordInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Địa chỉ email không hợp lệ.",
    };
  }

  const origin = await resolveAppOrigin();
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    },
  );

  if (error) {
    return {
      ok: false,
      message: mapSupabaseAuthError(error),
    };
  }

  return {
    ok: true,
    message:
      "Nếu email tồn tại trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đi. Vui lòng kiểm tra hộp thư đến và thư rác.",
  };
}

export async function updatePasswordAction(
  rawInput: z.input<typeof resetPasswordInputSchema>,
): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message:
        "Hệ thống chưa được cấu hình kết nối Supabase trong .env.local.",
    };
  }

  const parsed = resetPasswordInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Mật khẩu mới chưa hợp lệ.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      message:
        "Phiên đặt lại mật khẩu đã hết hạn hoặc không hợp lệ. Vui lòng gửi lại yêu cầu quên mật khẩu.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      message: mapSupabaseAuthError(error),
    };
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: "Đặt lại mật khẩu thành công. Bạn đã có thể sử dụng mật khẩu mới.",
    redirectTo: "/",
  };
}

export async function signOutAction(): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: true, message: "Đã đăng xuất.", redirectTo: "/login" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return {
      ok: false,
      message: mapSupabaseAuthError(error),
    };
  }

  const cookieStore = await cookies();
  cookieStore.delete(REMEMBER_ME_COOKIE);
  cookieStore.delete(ACTIVE_ROLE_COOKIE);
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: "Đã đăng xuất khỏi tài khoản.",
    redirectTo: "/login",
  };
}

export async function setActiveRoleCookieAction(
  role: ParticipantRole,
): Promise<void> {
  const parsed = z.enum(["worker", "employer"]).safeParse(role);
  if (!parsed.success) return;
  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ROLE_COOKIE, parsed.data, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}
