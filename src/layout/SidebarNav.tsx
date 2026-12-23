import React from 'react';
import { APP_ROUTES, MainTab } from '../app/routes';

interface SidebarNavProps {
  activeTab: MainTab;
  collapsed: boolean;
  onSelect: (tab: MainTab) => void;
}

const GROUPS: Array<{ key: 'principal' | 'config' | 'analise'; label: string }> = [
  { key: 'principal', label: 'Operação' },
  { key: 'config', label: 'Ajustes' },
  { key: 'analise', label: 'Análise' },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({ activeTab, collapsed, onSelect }) => {
  return (
    <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
      {GROUPS.map((group) => {
        const items = APP_ROUTES.filter((r) => r.group === group.key);
        return (
          <div key={group.key} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-500 select-none">
                {group.label}
              </div>
            )}
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  onClick={() => onSelect(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    collapsed ? 'justify-center p-2.5' : 'px-2.5 py-2'
                  } ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="font-medium truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
};
