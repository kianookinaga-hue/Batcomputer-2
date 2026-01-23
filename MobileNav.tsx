import { useLocation, Link } from "wouter";
import { LayoutDashboard, Wrench, Brain, Target } from "lucide-react";

const navItems = [
  { path: "/", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/gadgets", icon: Wrench, label: "Gadgets" },
  { path: "/training", icon: Target, label: "Training" },
  { path: "/oracle", icon: Brain, label: "Loona" },
];

export function MobileNav() {
  const [location] = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#0b0b0b] border-t border-[#3a0000] z-50 md:hidden safe-area-bottom">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = location === item.path;
          const Icon = item.icon;
          return (
            <Link key={item.path} href={item.path}>
              <button
                className={`flex flex-col items-center justify-center w-16 h-14 transition-colors ${
                  isActive 
                    ? "text-[#d22]" 
                    : "text-[#d22]/40"
                }`}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <Icon className={`w-5 h-5 mb-1 ${isActive ? "animate-pulse" : ""}`} />
                <span className="text-[9px] uppercase tracking-wider font-medium">
                  {item.label}
                </span>
                {isActive && (
                  <div className="absolute bottom-1 w-6 h-0.5 bg-[#d22]" />
                )}
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
