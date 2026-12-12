/**
 * Maps Supabase Auth and database errors into clear, natural Vietnamese messages.
 * Never exposes raw English/internal Supabase error strings to end users.
 */
export function mapSupabaseAuthError(error: unknown): string {
  if (!error || typeof error !== "object") {
    return "Không thể thực hiện yêu cầu xác thực lúc này. Vui lòng thử lại.";
  }

  const err = error as {
    code?: string;
    message?: string;
    status?: number;
  };

  const code = (err.code ?? "").toLowerCase();
  const msg = (err.message ?? "").toLowerCase();

  if (
    code === "invalid_credentials" ||
    msg.includes("invalid login credentials")
  ) {
    return "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.";
  }

  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) {
    return "Email của bạn chưa được xác nhận. Vui lòng kiểm tra hộp thư đến (hoặc thư rác) và nhấn vào liên kết kích hoạt.";
  }

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    msg.includes("user already registered") ||
    msg.includes("already been registered")
  ) {
    return "Địa chỉ email này đã được đăng ký. Vui lòng đăng nhập hoặc đặt lại mật khẩu.";
  }

  if (
    code === "weak_password" ||
    msg.includes("password should be at least")
  ) {
    return "Mật khẩu chưa đủ mạnh. Vui lòng dùng mật khẩu tối thiểu 8 ký tự gồm chữ và số.";
  }

  if (
    code === "same_password" ||
    msg.includes("different from the old password")
  ) {
    return "Mật khẩu mới phải khác với mật khẩu hiện tại của bạn.";
  }

  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    err.status === 429 ||
    msg.includes("rate limit") ||
    msg.includes("for security purposes, you can only request this")
  ) {
    return "Bạn đã gửi quá nhiều yêu cầu liên tiếp. Vui lòng đợi ít phút rồi thử lại.";
  }

  if (
    code === "otp_expired" ||
    code === "flow_state_expired" ||
    code === "flow_state_not_found" ||
    code === "bad_code_verifier" ||
    msg.includes("expired") ||
    msg.includes("invalid flow state")
  ) {
    return "Liên kết xác thực đã hết hạn hoặc không hợp lệ. Vui lòng yêu cầu gửi lại liên kết mới.";
  }

  if (code === "signup_disabled" || msg.includes("signups not allowed")) {
    return "Hệ thống tạm thời chưa mở đăng ký tài khoản mới.";
  }

  if (
    code === "validation_failed" ||
    code === "invalid_email" ||
    msg.includes("unable to validate email")
  ) {
    return "Địa chỉ email không hợp lệ. Vui lòng kiểm tra lại.";
  }

  if (
    code === "session_not_found" ||
    code === "no_authorization" ||
    err.status === 401
  ) {
    return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  }

  if (msg.includes("fetch") || msg.includes("network")) {
    return "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.";
  }

  return "Đã xảy ra lỗi trong quá trình xác thực. Vui lòng thử lại sau.";
}

export function mapDatabaseError(error: unknown, fallback?: string): string {
  if (!error || typeof error !== "object") {
    return fallback ?? "Không thể lưu dữ liệu lúc này. Vui lòng thử lại.";
  }

  const err = error as { code?: string; message?: string };
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();

  if (code === "23505") {
    return "Dữ liệu này đã tồn tại trên hệ thống.";
  }
  if (code === "42501" || msg.includes("row-level security")) {
    return "Bạn không có quyền thực hiện thao tác này.";
  }
  if (msg.includes("cannot apply to their own job")) {
    return "Chủ quán không thể tự ứng tuyển vào tin tuyển dụng của doanh nghiệp mình.";
  }
  if (msg.includes("terminal application status")) {
    return "Đơn ứng tuyển đã có quyết định cuối cùng và không thể thay đổi.";
  }
  if (msg.includes("bilateral confirmation")) {
    return "Cần cả hai bên cùng xác nhận trước khi hoàn tất giao dịch.";
  }

  return fallback ?? "Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.";
}
