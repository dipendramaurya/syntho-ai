import { NavLink } from 'react-router-dom';
import { BarChart3, Bookmark, Clock3, CreditCard, Image as ImageIcon, LayoutDashboard, Settings, Sparkles, Tag, Users, WalletCards } from 'lucide-react';

const links = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/generator', label: 'Generator', icon: Sparkles },
  { to: '/media', label: 'Media Studio', icon: ImageIcon },
  { to: '/history', label: 'History', icon: Clock3 },
  { to: '/favorites', label: 'Saved outputs', icon: Bookmark },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/prompts', label: 'Prompt library', icon: Tag },
  { to: '/teams', label: 'Teams', icon: Users },
  { to: '/pricing', label: 'Plans', icon: WalletCards },
  { to: '/billing', label: 'Billing', icon: CreditCard },
  { to: '/settings', label: 'Account settings', icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <h3 className="section-title">Workspace</h3>
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Icon size={18} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </aside>
  );
}
