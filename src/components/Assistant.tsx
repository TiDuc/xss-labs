import { assistantEnabled } from "@/lib/assistant";
import { getSession } from "@/lib/player";
import ChatWidget from "./ChatWidget";

// Chỉ hiện khi server đã cấu hình API key và người chơi đã đăng nhập, đã có username.
export default async function Assistant() {
  if (!assistantEnabled) return null;
  const session = await getSession();
  if (!session) return null;
  return <ChatWidget />;
}
