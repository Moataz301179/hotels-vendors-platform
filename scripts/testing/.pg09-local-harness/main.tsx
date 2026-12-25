import React from 'react';
import { createRoot } from 'react-dom/client';
import '@/app/globals.css';
import { PayablesClient } from '@/components/v2/payables-client';

createRoot(document.getElementById('root')!).render(
  <main className="hv-page"><PayablesClient /></main>
);
