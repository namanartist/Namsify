import React from 'react';
import { NavLink } from 'react-router-dom';
import { AudioLines, Clock3, Compass, Disc3, Heart, Home, Library, ListMusic, Mic2, Music2, Radio, Search, Settings, SlidersHorizontal, Users } from 'lucide-react';
import { Brand } from './EntryPages.jsx';
import { mobileNavigation } from './navigation.js';

const groups = [
  { label: 'Discover', items: [
    ['home', 'Home', Home], ['search', 'Search', Search], ['trending', 'Browse', Compass], ['for-you', 'For you', Radio],
  ] },
  { label: 'Collection', items: [
    ['library', 'Library', Library], ['liked', 'Liked songs', Heart], ['history', 'Recently played', Clock3],
  ] },
  { label: 'Tools', items: [
    ['artists', 'Independent artists', Music2], ['artist-studio', 'Artist Studio', Mic2], ['archive', 'Open music', Disc3], ['together', 'Listen together', Users], ['dj', 'DJ Studio', SlidersHorizontal],
  ] },
];
const navigation = [...groups.flatMap(group => group.items), ['profile', 'Settings', Settings]];

export function pagePath(page, listId) {
  if (page === 'home') return '/app';
  if (['playlist','together'].includes(page) && listId) return '/app/' + page + '/' + encodeURIComponent(listId);
  return '/app/' + page;
}

function PageLink({ item }) {
  const [id, label, Icon] = item;
  return <NavLink end to={pagePath(id)} className={({ isActive }) => isActive ? 'selected' : ''}>
    <Icon size={20} strokeWidth={1.7} /><span>{label}</span>
  </NavLink>;
}

export function Sidebar({ name, username, lists, openQueue }) {
  return <aside className="ns-sidebar">
    <Brand to="/app" />
    <nav className="rail-menu" aria-label="Main navigation">
      {groups.map(group => <div className="nav-group" key={group.label}>
        <p>{group.label}</p>
        {group.items.map(item => <PageLink key={item[0]} item={item} />)}
      </div>)}
      {lists.length > 0 && <div className="nav-group"><p>Playlists</p>{lists.map(list => <NavLink key={list.id}
        className={({ isActive }) => isActive ? 'selected' : ''} to={pagePath('playlist', list.id)}>
        <ListMusic size={18} /><span>{list.name}</span>
      </NavLink>)}</div>}
      <button className="rail-queue" onClick={openQueue}><AudioLines size={19} />Play queue</button>
    </nav>
    <NavLink className="rail-profile" to="/app/profile" aria-label="Profile and settings">
      <span className="profile-initial">{(name || 'G').trim().slice(0, 1).toUpperCase() || 'G'}</span>
      <span><strong>{name || 'Listener'}</strong><small>Device profile</small></span>
      <Settings size={18} />
    </NavLink>
  </aside>;
}

export function MobileNav() {
  return <nav className="ns-mobile-nav" aria-label="Mobile navigation">
    {mobileNavigation(navigation).map(item => <PageLink key={item[0]} item={item} />)}
  </nav>;
}
