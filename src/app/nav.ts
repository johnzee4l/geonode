import {
  Activity,
  Building2,
  ClipboardCheck,
  ClipboardList,
  CloudRain,
  Database,
  FileText,
  FolderKanban,
  Gauge,
  Info,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Map,
  Megaphone,
  Radio,
  ScrollText,
  Settings,
  ShieldCheck,
  Target,
  Trees,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavGroup {
  titleKey: string;
  items: NavItem[];
}

export const PUBLIC_NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', labelKey: 'nav.map', icon: Map },
  { to: '/weather', labelKey: 'nav.weather', icon: CloudRain },
  { to: '/advisories', labelKey: 'nav.advisories', icon: Megaphone },
  { to: '/reports', labelKey: 'nav.reports', icon: FileText },
  { to: '/about', labelKey: 'nav.about', icon: Info },
];

export const STAFF_NAV: NavItem[] = [
  { to: '/app', labelKey: 'nav.overview', icon: Gauge, end: true },
  { to: '/app/map', labelKey: 'nav.map', icon: Map },
  { to: '/app/watersheds', labelKey: 'nav.watersheds', icon: Layers },
  { to: '/app/priority', labelKey: 'nav.priority', icon: Target },
  { to: '/app/reports', labelKey: 'nav.reportManagement', icon: FileText },
  { to: '/', labelKey: 'nav.publicSurface', icon: ShieldCheck, end: true },
];

export const DENR_NAV_GROUPS: NavGroup[] = [
  {
    titleKey: 'nav.overview',
    items: [
      { to: '/app', labelKey: 'nav.overview', icon: Gauge, end: true },
      { to: '/app/map', labelKey: 'nav.map', icon: Map },
    ],
  },
  {
    titleKey: 'nav.analysis',
    items: [
      { to: '/app/watersheds', labelKey: 'nav.watersheds', icon: Layers },
      { to: '/app/analytics/anomalies', labelKey: 'nav.anomalies', icon: Activity },
      { to: '/app/analytics/outlook', labelKey: 'nav.outlook', icon: TrendingUp },
      { to: '/app/analytics/land-cover', labelKey: 'nav.landCover', icon: Trees },
    ],
  },
  {
    titleKey: 'nav.priority',
    items: [
      { to: '/app/priority', labelKey: 'nav.priority', icon: Target },
      { to: '/app/recommendations', labelKey: 'nav.recommendations', icon: Lightbulb },
      { to: '/app/validations', labelKey: 'nav.validations', icon: ClipboardCheck },
    ],
  },
  {
    titleKey: 'nav.delivery',
    items: [
      { to: '/app/reports', labelKey: 'nav.reportManagement', icon: FileText },
      { to: '/app/plans', labelKey: 'nav.plans', icon: ClipboardList },
      { to: '/app/projects', labelKey: 'nav.projects', icon: FolderKanban },
      { to: '/app/advisories', labelKey: 'nav.advisoryManagement', icon: Megaphone },
      { to: '/app/sensors', labelKey: 'nav.sensors', icon: Radio },
    ],
  },
  {
    titleKey: 'nav.settings',
    items: [{ to: '/app/settings', labelKey: 'nav.settings', icon: Settings }],
  },
];

export const ADMIN_NAV: NavItem[] = [
  { to: '/admin/users', labelKey: 'nav.users', icon: Users },
  { to: '/admin/data-sources', labelKey: 'nav.dataSources', icon: Database },
  { to: '/admin/audit', labelKey: 'nav.audit', icon: ScrollText },
];

export const MUNICIPALITY_LINKS = [
  { id: 'boac', name: 'Boac' },
  { id: 'mogpog', name: 'Mogpog' },
  { id: 'santa-cruz', name: 'Santa Cruz' },
  { id: 'gasan', name: 'Gasan' },
  { id: 'torrijos', name: 'Torrijos' },
  { id: 'buenavista', name: 'Buenavista' },
];

export const ADMIN_CONSOLE_ICON = ShieldCheck;
export const BUILDING_ICON = Building2;
