export type RoleLike = string | { name?: unknown } | null | undefined;

export type UserLike = {
  role?: RoleLike;
} | null | undefined;

export const getRoleName = (role: RoleLike) => {
  if (typeof role === "string") {
    return role;
  }

  if (role && typeof role === "object" && typeof role.name === "string") {
    return role.name;
  }

  return "";
};

export const getUserRoleName = (user: UserLike) => getRoleName(user?.role);

export const getUserRole = (user: UserLike) => getUserRoleName(user).trim().toLowerCase();

export const isGarzonRole = (user: UserLike) => getUserRole(user).includes("garzon");

export const isBarmanRole = (user: UserLike) => getUserRole(user).includes("barman");

export const isHostessRole = (user: UserLike) => getUserRole(user).includes("anfitriona");

export const isAdminRole = (user: UserLike) => getUserRole(user).includes("admin");

export const isCajeroRole = (user: UserLike) => {
  const role = getUserRole(user);
  return role === "cajero" || role === "cajera";
};

export const isCajeroOrAdminRole = (user: UserLike) => isCajeroRole(user) || isAdminRole(user);

export const userRoleMatches = (user: UserLike, expectedRole: string) =>
  getUserRole(user).includes(expectedRole.trim().toLowerCase());

export function nombreRolLegible(rol?: string | null): string {
  const limpio = (rol ?? '').trim();
  if (!limpio) return 'Sin rol';
  const base = limpio.toLowerCase() === 'garzon' ? 'garzón' : limpio.toLowerCase();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export type HomeRoute = '/(app)/garzon/(tabs)' | '/(app)/anfitriona/(tabs)' | '/(app)/barman/(tabs)' | '/(app)/cajero/(tabs)';

export function getHomeRouteByRole(user: UserLike): HomeRoute | null {
  if (isGarzonRole(user)) {
    return '/(app)/garzon/(tabs)';
  } else if (isHostessRole(user)) {
    return '/(app)/anfitriona/(tabs)';
  } else if (isBarmanRole(user)) {
    return '/(app)/barman/(tabs)';
  } else if (isCajeroRole(user) || isAdminRole(user)) {
    return '/(app)/cajero/(tabs)';
  }
  return null;
}
