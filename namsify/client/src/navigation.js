export const MOBILE_NAV_IDS = Object.freeze(['home', 'search', 'trending', 'library', 'profile']);
export function mobileNavigation(items) {
  return MOBILE_NAV_IDS.map(id => items.find(item => Array.isArray(item) && item[0] === id)).filter(Boolean);
}
