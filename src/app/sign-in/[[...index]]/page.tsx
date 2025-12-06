'use client';

import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center px-4">
      <SignIn
        appearance={{
          elements: {
            formButtonPrimary: "bg-cyan-500 hover:bg-cyan-400 text-black",
            card: "bg-black/50 border border-white/10 backdrop-blur",
          },
        }}
        redirectUrl="/"
      />
    </div>
  );
}

