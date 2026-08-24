import { AuthForm } from "@/components/AuthForm";
import { AnimatedBackground } from "@/components/AnimatedBackground";

export default function LoginPage() {
  return (
    <>
      <AnimatedBackground />
      <AuthForm mode="login" />
    </>
  );
}
