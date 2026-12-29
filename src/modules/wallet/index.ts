export const offers = {
  boost: { label: "Đẩy tin lên đầu", price: 29000, detail: "Ưu tiên trong 1 giờ. Tin được đẩy gần nhất đứng trước." },
  urgent: { label: "Tuyển gấp", price: 49000, detail: "Gắn nhãn nổi bật trên danh sách tuyển dụng trong 24 giờ." },
} as const;

export function vnd(value: number) {
  return value.toLocaleString("vi-VN") + " đ";
}
