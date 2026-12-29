import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";

// Chỉ đăng nhập bằng email + mật khẩu. Username chọn ngay lúc đăng ký (hiện trên scoreboard).
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  session: {
    // Mỗi request vào /lab đều cần phiên: cache 60s trong cookie đã ký, khỏi truy vấn Postgres mỗi lần.
    cookieCache: { enabled: true, maxAge: 60 },
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  advanced: {
    ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
  },
  plugins: [
    // Username hiện trên scoreboard. Đặt một lần, không đổi được.
    username({ minUsernameLength: 3, maxUsernameLength: 20, immutableUsername: true }),
    nextCookies(), // phải đứng cuối
  ],
});

export type Session = typeof auth.$Infer.Session;
