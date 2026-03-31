import type { User, UserRole as Role } from '../types/types';

export const ROLE_PERMISSIONS: Record<Role, { label: string; description: string; permissions: string[] }> = {
  astronaut: {
    label: 'Astronaut',
    description: 'Crew member with access to personal schedules and mission activities',
    permissions: ['view_schedule', 'view_mission', 'update_own_activities', 'add_comment'],
  },
  operator: {
    label: 'Operator',
    description: 'Mission operator with full control over missions and schedules',
    permissions: [
      'view_schedule',
      'view_mission',
      'create_mission',
      'edit_mission',
      'manage_crew',
      'manage_activities',
      'add_comment',
    ],
  },
  viewer: {
    label: 'Viewer',
    description: 'Read-only access to view missions and schedules',
    permissions: ['view_schedule', 'view_mission'],
  },
  admin: {
    label: 'Administrator',
    description: 'Full system access including user management',
    permissions: [
      'view_schedule',
      'view_mission',
      'create_mission',
      'edit_mission',
      'delete_mission',
      'manage_crew',
      'manage_activities',
      'manage_users',
      'add_comment',
      'update_own_activities',
    ],
  },
};

export const getRoleBadgeColor = (role: Role) => {
  const colors: Record<Role, string> = {
    admin: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
    operator: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
    astronaut: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
    viewer: 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300',
  };

  return colors[role];
};

export const hasPermission = (user: User | null, permission: string): boolean => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return ROLE_PERMISSIONS[user.role]?.permissions.includes(permission) || false;
};

