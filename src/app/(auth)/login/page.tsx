import { LoginForm } from "@/components/auth/login-form";
import { safeNext } from "@/lib/utils";

export const metadata = {
  title: "Log in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string; reason?: string }>;
}) {
  const sp = await searchParams;
  const nextUrl = safeNext(sp.next, "/dashboard");
  const initialEmail = typeof sp.email === "string" ? sp.email : "";
  const showProtectedNotice = Boolean(sp.next);

  return (
    <LoginForm
      nextUrl={nextUrl}
      initialEmail={initialEmail}
      showProtectedNotice={showProtectedNotice}
    />
  );
}
