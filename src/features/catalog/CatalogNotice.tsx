import { AlertTriangle, RefreshCw } from "lucide-react";
import { useCatalog } from "./CatalogContext";

export function CatalogNotice() {
  const { loading, usingFallback, retry } = useCatalog();
  if (loading) return <p className="catalog-notice" role="status">Refreshing the collection…</p>;
  if (!usingFallback) return null;
  return (
    <div className="catalog-notice catalog-notice--warning" role="status">
      <AlertTriangle size={17} aria-hidden="true" />
      <span>Showing the preview collection while live availability reconnects.</span>
      <button type="button" onClick={retry}><RefreshCw size={15} aria-hidden="true" /> Retry</button>
    </div>
  );
}
