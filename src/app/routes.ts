import {
  Play,
  Rocket,
  Globe,
  Compass,
  Activity,
  Atom,
  FileText,
  FolderTree,
  LucideIcon,
} from 'lucide-react';

export type MainTab =
  | 'simulador'
  | 'cenarios'
  | 'construtor'
  | 'ambiente'
  | 'graficos'
  | 'laboratorio'
  | 'relatorio'
  | 'arquitetura';

export interface RouteItem {
  id: MainTab;
  label: string;
  shortDesc: string;
  icon: LucideIcon;
  group: 'principal' | 'config' | 'analise';
}

export const APP_ROUTES: RouteItem[] = [
  { id: 'simulador', label: 'Simulador', shortDesc: 'Mapa e interceptação', icon: Play, group: 'principal' },
  { id: 'cenarios', label: 'Cenários', shortDesc: 'Missões prontas', icon: Compass, group: 'principal' },
  { id: 'construtor', label: 'Veículo', shortDesc: 'Estágios e empuxo', icon: Rocket, group: 'config' },
  { id: 'ambiente', label: 'Planeta', shortDesc: 'Gravidade e ar', icon: Globe, group: 'config' },
  { id: 'graficos', label: 'Gráficos', shortDesc: 'Curvas de voo', icon: Activity, group: 'analise' },
  { id: 'relatorio', label: 'Relatório', shortDesc: 'Resumo e CEP', icon: FileText, group: 'analise' },
  { id: 'laboratorio', label: 'Física', shortDesc: 'Leis e testes', icon: Atom, group: 'analise' },
  { id: 'arquitetura', label: 'Arquitetura', shortDesc: 'Pastas e fluxo', icon: FolderTree, group: 'analise' },
];
