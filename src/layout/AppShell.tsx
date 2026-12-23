import React, { useState } from 'react';
import { Menu, X, PanelLeftClose, PanelLeftOpen, Orbit } from 'lucide-react';
import { MainTab } from '../app/routes';
import { SidebarNav } from './SidebarNav';

interface AppShellProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ activeTab, onChangeTab, children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const handleSelectTab = (tab: MainTab) => {
    onChangeTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#06090F] text-slate-100 flex flex-col lg:flex-row">
      {/* Barra superior compacta apenas em telas pequenas (mobile/tablet) */}
      <header className="lg:hidden sticky top-0 z-40 h-12 px-3 bg-[#0B111C]/95 backdrop-blur border-b border-slate-800/90 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            id="btn-mobile-menu"
            onClick={() => setMobileMenuOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <Orbit className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-sm font-semibold tracking-tight text-slate-100 truncate">
              Simulador Balístico
            </span>
          </div>
        </div>
      </header>

      {/* Drawer lateral móvel (menu hambúrguer) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#0B111C] border-r border-slate-800 flex flex-col h-full shadow-2xl">
            <div className="h-14 px-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Orbit className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-semibold text-slate-100 whitespace-nowrap">
                  Simulador Balístico
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Fechar menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <SidebarNav activeTab={activeTab} collapsed={false} onSelect={handleSelectTab} />
          </aside>
        </div>
      )}

      {/* Sidebar retrátil em desktop */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen bg-[#0B111C] border-r border-slate-800/90 shrink-0 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div
          className={`h-14 border-b border-slate-800/90 flex items-center ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <Orbit className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap truncate">
                Simulador Balístico
              </span>
            </div>
          )}
          <button
            id="btn-toggle-sidebar"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-label={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <SidebarNav activeTab={activeTab} collapsed={sidebarCollapsed} onSelect={handleSelectTab} />
      </aside>

      {/* Área principal */}
      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-5">
        <div className="max-w-[1440px] mx-auto">{children}</div>
      </main>
    </div>
  );
};
