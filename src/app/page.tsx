import YenNgocApp from "@/components/YenNgocApp";
import { getCurrentUser } from "@/lib/auth";
import { getUserProgress } from "@/lib/progress-repo";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let user = null;
  let initialProgress = null;

  try {
    user = await getCurrentUser();
    if (user) {
      initialProgress = await getUserProgress(user.id).catch(() => null);
    }
  } catch {
    user = null;
    initialProgress = null;
  }

  return <YenNgocApp initialUser={user} initialProgress={initialProgress} />;
}
