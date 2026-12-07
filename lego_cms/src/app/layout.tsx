import './globals.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import React from 'react';

import { FavoritesProvider } from './(main)/contexts/FavoritesContext';
import { AuthProvider } from './(main)/contexts/AuthContext';
import { SearchProvider } from './(main)/contexts/SearchContext';

export const metadata = {
  title: 'Pick A Brick - LEGO Store',
  description: 'Where all the best and antique lego called gathered',
  other: {
    'color-scheme': 'light only',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-bs-theme="light" style={{ colorScheme: 'light only' }}>
      <body style={{ backgroundColor: '#ffffff', color: '#171717' }}>
        <AuthProvider>
          <FavoritesProvider>
            <SearchProvider>
              {children}
            </SearchProvider>
          </FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
