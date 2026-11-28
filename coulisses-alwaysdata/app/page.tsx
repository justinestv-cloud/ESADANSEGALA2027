import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sessionCookie, validSession } from '@/lib/editor-auth';
import GalaApp from './gala-app';

// Les Coulisses sont réservées au bureau : sans session valide, on renvoie vers la connexion.
export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!validSession((await cookies()).get(sessionCookie)?.value)) redirect('/connexion');
  return <GalaApp />;
}
