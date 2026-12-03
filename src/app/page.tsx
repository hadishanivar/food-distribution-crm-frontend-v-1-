"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCrm } from "@/lib/store/crm-provider";
import { roleMeta } from "@/lib/utils/format";
import { Icon } from "@/components/ui/icons";

export default function HomePage() {
  const { ready, currentUser } = useCrm();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    router.replace(currentUser ? roleMeta[currentUser.role].home : "/login");
  }, [ready, currentUser, router]);

  return (
    <div className="grid min-h-screen place-items-center bg-brand-950">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid h-16 w-16 animate-pulse place-items-center rounded-3xl bg-gradient-to-br from-brand-300 to-brand-500 text-brand-950">
          <Icon name="box" className="h-8 w-8" strokeWidth={2} />
        </span>
        <div>
          <p className="text-lg font-extrabold text-white">پخش پارمیس</p>
          <p className="mt-1 text-xs text-brand-200/70">در حال ورود به سامانه…</p>
        </div>
      </div>
    </div>
  );
}
