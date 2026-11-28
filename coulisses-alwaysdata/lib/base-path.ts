// Chemin sous lequel le site est servi : https://esadanse.alwaysdata.net/coulisses
// Utilisé par next.config.ts et pour les adresses écrites à la main (API, images, redirections).
// Les polices de app/globals.css reprennent ce chemin en dur : les modifier aussi s'il change.
export const BASE_PATH = '/coulisses';
export const withBase = (path: string) => BASE_PATH + path;
