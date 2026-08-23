import { AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";

export type LegalPageKind = "contact" | "pickup" | "privacy" | "cancellation" | "refunds" | "grievance";

const pageContent: Record<LegalPageKind, { eyebrow: string; title: string; summary: string }> = {
  contact: { eyebrow: "Contact", title: "How to reach Krishil", summary: "Verified business contact details and service hours are awaiting owner approval." },
  pickup: { eyebrow: "Pickup", title: "Vadodara pickup information", summary: "The exact pickup process, location and collection hours are awaiting owner approval." },
  privacy: { eyebrow: "Privacy", title: "Privacy information", summary: "The business privacy notice has not yet been reviewed or approved by the owner." },
  cancellation: { eyebrow: "Orders", title: "Cancellation information", summary: "Cancellation windows and made-to-order conditions are awaiting owner approval." },
  refunds: { eyebrow: "Orders", title: "Refund information", summary: "Refund eligibility, timing and process are awaiting owner approval." },
  grievance: { eyebrow: "Support", title: "Consumer grievance contact", summary: "The designated grievance contact and response hours are awaiting owner approval." },
};

export function LegalPage({ kind }: { kind: LegalPageKind }) {
  const content = pageContent[kind];
  return (
    <section className="legal-page page-width" aria-labelledby="legal-title">
      <p className="eyebrow">{content.eyebrow}</p>
      <h1 id="legal-title">{content.title}</h1>
      <div className="draft-notice" role="note"><AlertTriangle aria-hidden="true" /><div><strong>Private-beta placeholder — not approved policy</strong><p>{content.summary} This page must be replaced with owner-reviewed information before public launch.</p></div></div>
      {kind === "contact" && <p>For the private beta, you can visit the verified <a href="https://www.instagram.com/krishil_resin_art/" target="_blank" rel="noreferrer">Krishil Resin Art Instagram profile</a>. Do not send payment or sensitive information through an unverified account.</p>}
      {kind === "pickup" && <p>Current beta orders are limited to local Vadodara pickup. The owner will confirm arrangements directly after reviewing the order.</p>}
      {!(["contact", "pickup"] as LegalPageKind[]).includes(kind) && <p>No policy terms are being represented on this placeholder page.</p>}
      <div className="commerce-actions"><Link className="button button-primary" to="/shop">Return to shop</Link><Link className="button button-secondary" to="/track">Track a request</Link></div>
    </section>
  );
}
