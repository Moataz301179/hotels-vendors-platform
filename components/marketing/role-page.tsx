"use client";

import Link from 'next/link';
import s from './role-page.module.css';
import { useLanguage } from '@/lib/i18n/language-context';

export type RoleRow = { title: string; body: string; tag?: string };
export type RoleSection = { kicker: string; heading: string; intro?: string; rows?: RoleRow[]; alt?: boolean; list?: { title: string; items: string[]; link?: { label: string; href: string } } };
export type RoleLoc = {
  eyebrow: string; title: string; lead: string;
  primary?: { label: string; href: string }; secondary?: { label: string; href: string };
  sections: RoleSection[];
  note?: { heading: string; body: string; links?: { label: string; href: string }[] };
  close?: { heading: string; body: string; cta: { label: string; href: string } };
};

export function RolePage({ en, ar }: { en: RoleLoc; ar: RoleLoc }) {
  const { locale } = useLanguage();
  const { eyebrow, title, lead, primary, secondary, sections, note, close } = locale === 'ar' ? ar : en;
  return (
    <main className={`hv-public-page ${s.page}`}>
      <section className={s.hero}><div className={s.wrap}>
        <p className={s.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        <p className={s.lead}>{lead}</p>
        {(primary || secondary) && <div className={s.actions}>
          {primary && <Link className={s.primary} href={primary.href}>{primary.label}</Link>}
          {secondary && <Link className={s.text} href={secondary.href}>{secondary.label}</Link>}
        </div>}
      </div></section>
      {sections.map((sec, i) => (
        <section className={`${s.sec} ${sec.alt ? s.alt : ''}`} key={i}><div className={`${s.wrap} ${s.grid}`}>
          <div><p className={s.kick}>{sec.kicker}</p><h2>{sec.heading}</h2>{sec.intro && <p className={s.intro}>{sec.intro}</p>}</div>
          <div>
            {sec.rows && <div className={s.rows}>{sec.rows.map((r, j) => (
              <article className={s.row} key={r.title}><span className={s.num}>{String(j + 1).padStart(2, '0')}</span>
                <div><h3>{r.title}</h3><p>{r.body}</p></div>{r.tag && <span className={s.tag}>{r.tag}</span>}</article>))}</div>}
            {sec.list && <div className={s.listBlock}><h3>{sec.list.title}</h3><ul>{sec.list.items.map((x) => <li key={x}>{x}</li>)}</ul>
              {sec.list.link && <p><Link className={s.text} href={sec.list.link.href}>{sec.list.link.label}</Link></p>}</div>}
          </div>
        </div></section>))}
      {note && <section className={s.sec}><div className={`${s.wrap} ${s.note}`}><h2>{note.heading}</h2><p>{note.body}</p>
        {note.links && <div className={s.links}>{note.links.map((l) => <Link className={s.text} key={l.href} href={l.href}>{l.label}</Link>)}</div>}</div></section>}
      {close && <section className={s.close}><div className={`${s.wrap} ${s.closeInner}`}><div><h2>{close.heading}</h2><p>{close.body}</p></div>
        <Link className={s.primary} href={close.cta.href}>{close.cta.label}</Link></div></section>}
    </main>
  );
}
