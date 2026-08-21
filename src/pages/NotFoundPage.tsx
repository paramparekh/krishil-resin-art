import { ArrowLeft, Home, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="not-found page-width">
      <div className="not-found-art"><span>4</span><Sparkles size={42} /><span>4</span></div>
      <span className="eyebrow">This piece wandered away</span>
      <h1>We couldn’t find that page.</h1>
      <p>The link may have changed, but there are plenty of handcrafted things waiting in the collection.</p>
      <div className="button-row"><Link className="button button-primary" to="/"><Home size={18} /> Go home</Link><Link className="button button-secondary" to="/shop"><ArrowLeft size={18} /> Browse the shop</Link></div>
    </section>
  );
}
