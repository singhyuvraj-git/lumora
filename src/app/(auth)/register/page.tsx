import { RegisterForm } from "@/components/auth/register-form";
import { safeNext } from "@/lib/utils";

export const metadata = {
  title: "Create your free account",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string }>;
}) {
  const sp = await searchParams;
  const nextUrl = safeNext(sp.next, "/dashboard");
  const initialEmail = typeof sp.email === "string" ? sp.email : "";

  return <RegisterForm nextUrl={nextUrl} initialEmail={initialEmail} />;
}
