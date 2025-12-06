'use client';

import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center px-4">
      <SignUp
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

