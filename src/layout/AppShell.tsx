import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-[#06090F] text-slate-100 flex flex-col lg:flex-row">
      {/* Barra superior compacta em telas mobile e tablet */}
      <header className="lg:hidden sticky top-0 z-50 h-12 px-3 sm:px-4 bg-[#0B111C]/95 backdrop-blur border-b border-slate-800/90 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            id="btn-mobile-menu"
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="w-10 h-10 -ml-1 flex items-center justify-center rounded-lg text-slate-200 hover:text-white hover:bg-slate-800/80 active:bg-slate-700/80 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <Orbit className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-sm font-semibold tracking-tight text-slate-100 truncate">
              Simulador Balístico
            </span>
          </div>
        </div>
      </header>

      {/* Overlay e menu lateral responsivo para mobile e tablet */}
      <div
        className={`lg:hidden fixed inset-x-0 top-12 bottom-0 z-40 transition-opacity duration-200 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileMenuOpen}
      >
        <button
          type="button"
          className="fixed inset-x-0 top-12 bottom-0 bg-black/70 backdrop-blur-xs cursor-pointer"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fechar menu ao tocar fora"
          tabIndex={mobileMenuOpen ? 0 : -1}
        />
        <aside
          id="mobile-nav-drawer"
          className={`relative z-10 w-64 sm:w-72 max-w-[82vw] h-full bg-[#0B111C] border-r border-slate-800 flex flex-col shadow-2xl transition-transform duration-200 ease-out ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Navegação</span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="w-9 h-9 -mr-1 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              aria-label="Fechar menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <SidebarNav activeTab={activeTab} collapsed={false} onSelect={handleSelectTab} />
        </aside>
      </div>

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
