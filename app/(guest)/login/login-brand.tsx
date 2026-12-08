"use client";

import Image from "next/image";
import { createContext, useContext, useState } from "react";

export type LoginCompany = { id: string; name: string; logo: string | null };

type LoginCompanyValue = {
  companies: LoginCompany[];
  companyId: string;
  companyName: string;
  logo: string | null;
  setCompanyId: (companyId: string) => void;
};

const LoginCompanyContext = createContext<LoginCompanyValue | null>(null);

export function LoginCompanyProvider({
  companies,
  children,
}: {
  companies: LoginCompany[];
  children: React.ReactNode;
}) {
  const [companyId, setCompanyId] = useState("");
  const selected = companies.find((company) => company.id === companyId);

  return (
    <LoginCompanyContext.Provider
      value={{
        companies,
        companyId,
        companyName: selected?.name || "Billing Portal",
        logo: selected?.logo ?? null,
        setCompanyId,
      }}
    >
      {children}
    </LoginCompanyContext.Provider>
  );
}

export function useLoginCompany() {
  const value = useContext(LoginCompanyContext);
  if (!value) throw new Error("Login company context is missing");
  return value;
}

export function LoginCompanyName() {
  return useLoginCompany().companyName;
}

function CompanyMark({ logo, wide = false }: { logo: string; wide?: boolean }) {
  const onWhite = logo.endsWith("/sy.png");
  const src = onWhite ? "/sy-on-white.png" : logo;
  return (
    <div className={`relative overflow-hidden rounded-xl ${onWhite ? "bg-white" : "bg-black"} ${wide ? "h-16 w-40" : "h-12 w-28"}`}>
      <Image src={src} alt="" fill sizes={wide ? "160px" : "112px"} className="object-contain p-1.5" />
    </div>
  );
}

export function LoginBrand({ variant }: { variant: "hero" | "compact" }) {
  const { companyName, logo } = useLoginCompany();

  if (variant === "compact") {
    return (
      <div className="flex items-center justify-center gap-3 lg:hidden">
        {logo ? <CompanyMark logo={logo} /> : null}
        <h1 className="text-lg font-semibold text-slate-900">{companyName}</h1>
      </div>
    );
  }

  return (
    <div className="relative flex items-center gap-4">
      {logo ? <CompanyMark logo={logo} wide /> : null}
      <h1 className="text-3xl font-semibold tracking-wide">{companyName}</h1>
    </div>
  );
}
