"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  async function handleClick() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button type="button" className="link-button" onClick={handleClick}>
      Sign out
    </button>
  );
}
