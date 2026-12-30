// @vitest-environment jsdom
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import Dashboard from '@/app/(app)/dashboard/page';
import { ActionQueue } from '@/components/v2/action-queue';
import { requestJson } from '@/lib/v2-http';

vi.mock('@/lib/v2-http', () => ({ requestJson: vi.fn() }));
vi.mock('@clerk/nextjs', () => ({ useAuth: () => ({isSignedIn:true}) }));
vi.mock('@/lib/i18n/language-context', () => ({useLanguage: () => ({tx:(s:string)=>s, t:(s:string)=>s})}));
let root: Root;
let host: HTMLDivElement;
async function render(element: ReactElement) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  root = createRoot(host);
  await act(async () => root.render(element));
}
afterEach(async () => {
  await act(async () => root?.unmount());
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it('shows a failure and retry when supplier work cannot load', async () => {
  vi.mocked(requestJson).mockRejectedValueOnce(new Error('Workspace unavailable'));
  await render(createElement(Dashboard));
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Workspace unavailable');
  expect(host.querySelector('button')!).toBeTruthy();
  expect(host.textContent).not.toContain('No RFQs need your response.');
});

it('renders a successful empty queue separately from a role restriction', async () => {
  vi.mocked(requestJson).mockResolvedValueOnce({role:'SUPPLIER', supplier:{
    bound:true, commercialBlock:null, rfqBlock:null, orderBlock:'Your role needs fulfilment permissions.', items:[],
  }});
  await render(createElement(Dashboard));
  expect(host.textContent).toContain('No RFQs need your response.');
  expect(host.textContent).toContain('Your role needs fulfilment permissions.');
  expect(host.textContent).not.toContain('No orders need your action.');
  expect(requestJson).toHaveBeenCalledTimes(1);
});

it('retries a failed action queue and only shows empty after a successful response', async () => {
  vi.mocked(requestJson).mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce({items:[]});
  await render(createElement(ActionQueue));
  expect(host.querySelector('[role=alert]')).toBeTruthy();
  await act(async () => host.querySelector('button')!.click());
  expect(host.textContent).toContain('Nothing is waiting on you');
  expect(host.querySelector('[role=alert]')).toBeNull();
});
