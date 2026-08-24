import { AuthForm } from "@/components/AuthForm";
import { AnimatedBackground } from "@/components/AnimatedBackground";

export default function RegisterPage() {
  return (
    <>
      <AnimatedBackground />
      <AuthForm mode="register" />
    </>
  );
}
