import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Shiftly',
    short_name: 'Shiftly',
    description: 'Workforce OS for Doctors & Healthcare Professionals',
    id: '/?utm_source=pwa',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait',
    theme_color: '#0f172a',
    background_color: '#0f172a',
    categories: ['medical', 'productivity', 'utilities'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-256x256.png',
        sizes: '256x256',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-384x384.png',
        sizes: '384x384',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'View Calendar',
        short_name: 'Calendar',
        description: 'Check upcoming hospital shifts and schedule',
        url: '/calendar',
        icons: [
          {
            src: '/icons/shortcut-calendar.png',
            sizes: '96x96',
            type: 'image/png',
          },
        ],
      },
      {
        name: 'Leave Requests',
        short_name: 'Leave',
        description: 'Manage shift leave requests',
        url: '/leave',
        icons: [
          {
            src: '/icons/shortcut-leave.png',
            sizes: '96x96',
            type: 'image/png',
          },
        ],
      },
      {
        name: 'Doctor Profile',
        short_name: 'Profile',
        description: 'View professional profile & departments',
        url: '/profile',
        icons: [
          {
            src: '/icons/shortcut-profile.png',
            sizes: '96x96',
            type: 'image/png',
          },
        ],
      },
    ],
  };
}
