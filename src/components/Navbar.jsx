import forcesTorquesIcon from '../assets/icons/forces-torques.svg';
import React from 'react';
import { Menu, Folder } from 'react-feather';
import { logo, home_menu, kowlagebase_menu, cam_menu, interaction_menu } from '../assets';
import { useStateContext } from '../contexts/ContextProvider';
import { useProject } from '../projects/ProjectProvider';
import './Navbar.css';
const menus = [
  { id: 0, label: 'Home', icon: home_menu },
  { id: 2, label: 'Skills & Objects', icon: kowlagebase_menu },
  { id: 1, label: 'Cameras', icon: cam_menu },
  { id: 4, label: 'Forces & Torques', icon: forcesTorquesIcon },
  { id: 3, label: 'VLA Actions', icon: interaction_menu },
];
export default function Navbar() {
  const { activeSideBar, setActiveSideBar, activeMenu, setActiveMenu } = useStateContext();
  const { current } = useProject();
  return <div className="vola-navbar">
    <div className="vola-brand-group">
      <button className="vola-sidebar-toggle" title="Toggle projects" aria-label="Toggle projects" aria-expanded={activeSideBar} onClick={() => setActiveSideBar(!activeSideBar)}><Menu size={20} /></button>
      <img className="vola-brand-logo" src={logo} alt="Hucenrotia Lab" draggable={false} />
    </div>
    <div className="vola-header-divider" />
    <nav className="vola-nav-group" aria-label="Main navigation">{menus.map(menu => <button key={menu.label} type="button" title={menu.label} aria-label={menu.label} aria-current={activeMenu === menu.id ? 'page' : undefined} className={`vola-menu-button ${activeMenu === menu.id ? 'is-active' : ''}`} onClick={() => setActiveMenu(menu.id)}><img src={menu.icon} alt="" draggable={false} /><span>{menu.label}</span></button>)}</nav>
    <div className="vola-header-project" title={current.name}><span className="vola-header-monogram">VOLA</span><span className="vola-header-project-name"><Folder size={14} /><span>{current.name}</span></span></div>
  </div>;
}
