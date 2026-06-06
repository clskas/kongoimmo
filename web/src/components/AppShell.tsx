import { ReactNode } from "react";
import { BottomNav } from "./BottomNav";
import { TopBar } from "./TopBar";

type Props = {
  subtitle?: string;
  title?: string;
  children: ReactNode;
  showNav?: boolean;
};

export function AppShell({ subtitle, title, children, showNav = true }: Props) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-white shadow-xl">
      <div className="flex items-center justify-center bg-[#2a1500] py-1.5">
        <div className="h-1.5 w-[70px] rounded bg-[#3a2000]" />
      </div>
      <div className="flex items-center justify-between bg-earth px-3.5 py-0.5 text-[9px] font-semibold text-white">
        <span>9:41</span>
        <span>●●● 4G 🔋</span>
      </div>
      <TopBar subtitle={subtitle} title={title} />
      <main className="flex-1 overflow-y-auto p-3">{children}</main>
      {showNav && <BottomNav />}
    </div>
  );
}
