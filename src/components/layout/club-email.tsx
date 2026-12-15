'use client';

import { useSiteContent } from '@/providers/site-content-provider';

/*
  The club's email as a mailto link, inside running text on a server page
  (the legal pages). It reads footer.contact.email, the address the footer
  shows, so changing it in the footer changes it here. The legal copy is
  not site content, so this is not a field in edit mode. Only the stored
  address ever shows: if it is emptied, the link is left out rather than
  replaced with a built-in one.
*/
export default function ClubEmail() {
  const { text } = useSiteContent();
  const email = text('footer.contact.email');
  if (!email) return null;

  return (
    <a href={`mailto:${email}`} className="text-accent-ink hover:underline">
      {email}
    </a>
  );
}
