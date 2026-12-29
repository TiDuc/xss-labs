import { createAuthClient } from "better-auth/react";
import { usernameClient } from "better-auth/client/plugins";

// baseURL bỏ trống: gọi /api/auth trên chính domain đang mở.
export const authClient = createAuthClient({ plugins: [usernameClient()] });
