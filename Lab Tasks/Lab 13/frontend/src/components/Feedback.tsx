import { useStore } from '../StoreContext';

export function Feedback() {
  const { error, clearError } = useStore();
  if (!error) return null;
  return (
    <div className="store-alert" role="alert">
      <span>{error}</span>
      <button type="button" aria-label="Dismiss message" onClick={clearError}>×</button>
    </div>
  );
}
