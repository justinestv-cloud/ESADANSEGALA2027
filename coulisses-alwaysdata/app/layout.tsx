import './globals.css';
import { withBase } from '@/lib/base-path';
export const metadata={title:'Coulisses · Le gala en toute sérénité',icons:{icon:withBase('/brand/esa-danse.png'),apple:withBase('/brand/esa-danse.png')},description:'Votre espace de préparation du gala de danse : tâches, bénévoles et rappels.',robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="fr"><body>{children}</body></html>}
