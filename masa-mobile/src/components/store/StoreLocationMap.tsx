import { ErrorBoundary } from '../ErrorBoundary';

type Props = { latitude: number; longitude: number };

/**
 * Loads the MapLibre store map only when the store profile renders it, so the
 * map's native module is not part of app start-up. If it fails on a device the
 * map is simply omitted.
 */
export function StoreLocationMap(props: Props): React.JSX.Element {
  return (
    <ErrorBoundary fallback={null}>
      <LazyMap {...props} />
    </ErrorBoundary>
  );
}

function LazyMap(props: Props): React.JSX.Element {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { StoreLocationMap: Impl } = require('./StoreLocationMapImpl') as typeof import('./StoreLocationMapImpl');
  return <Impl {...props} />;
}
