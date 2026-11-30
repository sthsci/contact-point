import { getChatGPTUser } from "../../chatgpt-auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const user = await getChatGPTUser();
  return Response.json(
    user
      ? { identity: user.userId, displayName: user.displayName }
      : { error: "Sign in first." },
    {
      status: user ? 200 : 401,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
