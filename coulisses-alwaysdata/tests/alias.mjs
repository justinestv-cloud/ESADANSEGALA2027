// Pour les tests lancés directement avec Node : résout l’alias « @/… » de tsconfig
// et les imports TypeScript sans extension, comme le fait Next au build.
import { registerHooks } from 'node:module';
const root = new URL('../', import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    // Next publie « next/server » sans champ exports : Node a besoin de l’extension.
    if (specifier === 'next/server') return next('next/server.js', context);
    if (specifier.startsWith('@/')) return next(new URL(specifier.slice(2) + '.ts', root).href, context);
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL?.endsWith('.ts'))
      return next(specifier + '.ts', context);
    return next(specifier, context);
  },
});
