import { lazy, Suspense, useMemo, useRef, useState, type ChangeEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ImagePlus, Lock, Redo2, RotateCcw, ShoppingBag, Trash2, Undo2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../features/cart/CartContext";
import { customizerConfigs, isProductType } from "../features/customizer/config";
import { calculateSuggestedPrice, createDesignSnapshot, formatInr, requiresOwnerReview, validateImage } from "../features/customizer/designEngine";
import type { DesignElement, ProductType } from "../features/customizer/types";
import { useDesignHistory } from "../features/customizer/useDesignHistory";
import "../styles/customizer.css";

const StudioCanvas = lazy(() => import("../features/customizer/StudioCanvas").then((module) => ({ default: module.StudioCanvas })));

type ToolTab = "template" | "color" | "words" | "photo" | "details";

const id = () => typeof crypto !== "undefined" && "randomUUID" in crypto
  ? crypto.randomUUID()
  : `element-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function readImage(file: File): Promise<{ width: number; height: number; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const source = URL.createObjectURL(file);
    image.onload = () => {
      const maxPreviewEdge = 1200;
      const scale = Math.min(1, maxPreviewEdge / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(source);
      resolve({ width: image.naturalWidth, height: image.naturalHeight, dataUrl: canvas.toDataURL("image/jpeg", 0.82) });
    };
    image.onerror = () => {
      URL.revokeObjectURL(source);
      reject(new Error("We could not read this image."));
    };
    image.src = source;
  });
}

export function StudioPage() {
  const params = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const initialType: ProductType = isProductType(params.productType) ? params.productType : "mantra-frame";
  const history = useDesignHistory(initialType);
  const { state } = history;
  const config = customizerConfigs[state.productType];
  const template = config.templates.find((item) => item.id === state.templateId) ?? config.templates[0];
  const selected = state.elements.find((item) => item.id === state.selectedElementId);
  const price = calculateSuggestedPrice(state);
  const ownerReview = requiresOwnerReview(state);
  const [tab, setTab] = useState<ToolTab>("template");
  const [toolboxOpen, setToolboxOpen] = useState(true);
  const [uploadError, setUploadError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  const decorationCounts = useMemo(() => state.elements.reduce<Record<string, number>>((counts, element) => {
    if (element.kind === "decoration") counts[element.value] = (counts[element.value] ?? 0) + 1;
    return counts;
  }, {}), [state.elements]);

  const chooseProduct = (type: ProductType) => {
    history.changeProduct(type);
    navigate(`/studio/${type}`, { replace: true });
    setTab("template");
  };

  const addText = (value: string) => {
    const existing = state.elements.find((item) => item.kind === "text");
    if (existing) {
      history.updateElement(existing.id, { value });
      return;
    }
    const zone = template.lockedZones.find((item) => item.id.includes("caption") || item.id.includes("mantra-safe"));
    const element: DesignElement = {
      id: id(), kind: "text", label: config.text.label, value,
      x: zone?.x ?? template.canvas.width * 0.19, y: zone ? zone.y + (zone.height - 82) / 2 : template.canvas.height * 0.48,
      width: zone?.width ?? template.canvas.width * 0.62, height: Math.min(82, zone?.height ?? 82), rotation: 0,
    };
    history.commit((current) => ({ ...current, elements: [...current.elements, element], selectedElementId: element.id }));
  };

  const addDecoration = (decorationId: string) => {
    if ((decorationCounts[decorationId] ?? 0) >= 2) {
      setNotice("You can place up to two of each detail in this first edition.");
      return;
    }
    const decoration = config.decorations.find((item) => item.id === decorationId)!;
    const count = state.elements.filter((item) => item.kind === "decoration").length;
    const element: DesignElement = {
      id: id(), kind: "decoration", label: decoration.name, value: decoration.id,
      x: 42 + (count * 54) % Math.max(54, template.canvas.width - 100), y: 52,
      width: 58, height: 58, rotation: 0,
    };
    history.commit((current) => ({ ...current, elements: [...current.elements, element], selectedElementId: element.id }));
  };

  const uploadPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadError(undefined);
    if (state.elements.filter((item) => item.kind === "photo").length >= config.photo.maxCount) {
      setUploadError(`This layout accepts up to ${config.photo.maxCount} photo${config.photo.maxCount === 1 ? "" : "s"}.`);
      return;
    }
    try {
      const image = await readImage(file);
      const error = validateImage({ name: file.name, type: file.type, size: file.size, width: image.width, height: image.height }, state.productType);
      if (error) {
        setUploadError(error);
        return;
      }
      const zones = template.lockedZones.filter((zone) => zone.id.includes("photo"));
      const zone = zones[state.elements.filter((item) => item.kind === "photo").length] ?? zones[0];
      const element: DesignElement = {
        id: id(), kind: "photo", label: file.name, value: image.dataUrl,
        x: zone ? zone.x + zone.width * .04 : 84, y: zone ? zone.y + zone.height * .04 : 86,
        width: zone ? zone.width * .92 : 350, height: zone ? zone.height * .92 : 360, rotation: 0,
      };
      history.commit((current) => ({ ...current, elements: [...current.elements, element], selectedElementId: element.id }));
      setNotice("Photo added. Drag it in the preview or use the position controls.");
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "We could not read this image.");
    }
  };

  const removeSelected = () => {
    if (!selected || selected.locked) return;
    history.commit((current) => ({
      ...current,
      elements: current.elements.filter((item) => item.id !== selected.id),
      selectedElementId: undefined,
    }));
  };

  const moveSelected = (dx: number, dy: number) => {
    if (selected) history.updateElement(selected.id, { x: selected.x + dx, y: selected.y + dy });
  };

  const addToCart = () => {
    const snapshot = createDesignSnapshot(state);
    addItem({
      productId: `custom-${state.productType}`,
      slug: state.productType,
      name: `Custom ${config.name}`,
      imageUrl: "/resin-art-collection.png",
      quantity: 1,
      unitPricePaise: snapshot.suggestedPricePaise,
      pricingMode: snapshot.requiresOwnerReview ? "quote" : "fixed",
      customization: {
        templateId: snapshot.templateId,
        templateVersion: String(snapshot.schemaVersion),
        productType: snapshot.productType,
        selections: JSON.parse(JSON.stringify(snapshot)) as Record<string, unknown>,
        customerNote: "Preview is illustrative; final handmade placement may vary slightly.",
      },
    });
    navigate("/cart");
  };

  return (
    <main className="studio-page">
      <header className="studio-intro">
        <div>
          <p className="studio-kicker">Krishil customization studio · beta</p>
          <h1>Compose a keepsake that can actually be made.</h1>
          <p>Choose from approved layouts, colors and materials. Every tool is bounded by how the studio crafts in resin.</p>
        </div>
        <Link className="studio-back-link" to="/shop">Back to shop</Link>
      </header>

      <section className="product-switcher" aria-labelledby="product-switcher-title">
        <div>
          <span id="product-switcher-title">What are you making?</span>
          <small>Two polished product types for the launch edition</small>
        </div>
        <div className="product-switcher-buttons">
          {(Object.keys(customizerConfigs) as ProductType[]).map((type) => (
            <button key={type} type="button" className={state.productType === type ? "active" : ""} onClick={() => chooseProduct(type)} aria-pressed={state.productType === type}>
              <b>{customizerConfigs[type].name}</b>
              <span>{customizerConfigs[type].eyebrow}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="studio-workspace">
        <div className="studio-preview-column">
          <div className="studio-preview-toolbar">
            <span><Lock size={15} /> Production-safe zones are locked</span>
            <div>
              <button type="button" onClick={history.undo} disabled={!history.canUndo} aria-label="Undo"><Undo2 size={18} /></button>
              <button type="button" onClick={history.redo} disabled={!history.canRedo} aria-label="Redo"><Redo2 size={18} /></button>
              <button type="button" onClick={history.reset} aria-label="Reset design"><RotateCcw size={18} /></button>
            </div>
          </div>
          <Suspense fallback={<div className="studio-canvas-loading" role="status">Preparing your design surface…</div>}>
            <StudioCanvas
              state={state}
              onSelect={(selectedElementId) => history.commit((current) => ({ ...current, selectedElementId }))}
              onMove={(elementId, x, y) => history.updateElement(elementId, { x, y })}
            />
          </Suspense>
          <p className="preview-disclaimer">Your screen is a placement guide. Resin flows naturally, so the handmade piece may have small variations in color, texture and decoration placement.</p>

          {selected && (
            <div className="position-controls" aria-label={`Position controls for ${selected.label}`}>
              <span>Move selected: <b>{selected.label}</b></span>
              <div>
                <button type="button" onClick={() => moveSelected(-8, 0)} aria-label="Move selected item left"><ChevronLeft /></button>
                <button type="button" onClick={() => moveSelected(0, -8)} aria-label="Move selected item up">↑</button>
                <button type="button" onClick={() => moveSelected(0, 8)} aria-label="Move selected item down">↓</button>
                <button type="button" onClick={() => moveSelected(8, 0)} aria-label="Move selected item right"><ChevronRight /></button>
                <button className="danger" type="button" onClick={removeSelected} aria-label="Remove selected item"><Trash2 size={18} /></button>
              </div>
            </div>
          )}
        </div>

        <aside className={`studio-tools ${toolboxOpen ? "open" : ""}`} aria-label="Customization toolbox">
          <button className="mobile-sheet-handle" type="button" onClick={() => setToolboxOpen((open) => !open)} aria-expanded={toolboxOpen}>
            <span>Customize {config.name}</span><ChevronDown size={20} />
          </button>
          <div className="studio-tabs" role="tablist" aria-label="Design tools">
            {(["template", "color", "words", ...(config.photo.maxCount ? ["photo"] : []), "details"] as ToolTab[]).map((item) => (
              <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => { setTab(item); setToolboxOpen(true); }}>{item}</button>
            ))}
          </div>
          <div className="tool-panel" role="tabpanel">
            {tab === "template" && <div className="option-stack">
              <h2>Start with a layout</h2>
              <p>Safe areas and overall proportions stay locked.</p>
              {config.templates.map((item) => <button className={state.templateId === item.id ? "option-card selected" : "option-card"} type="button" key={item.id} onClick={() => history.setTemplate(item.id)}><span><b>{item.name}</b><small>{item.description}</small></span><strong>{formatInr(item.basePricePaise)}+</strong></button>)}
            </div>}
            {tab === "color" && <div className="option-stack">
              <h2>Resin palette</h2><p>Colors are curated to stay balanced after curing.</p>
              {config.palettes.map((palette) => <button className={state.paletteId === palette.id ? "palette-option selected" : "palette-option"} type="button" key={palette.id} onClick={() => history.commit((current) => ({ ...current, paletteId: palette.id }))}><span className="palette-dots">{palette.colors.map((color) => <i key={color} style={{ background: color }} />)}</span><b>{palette.name}</b></button>)}
            </div>}
            {tab === "words" && <div className="option-stack">
              <h2>{config.text.label}</h2><p>Up to {config.text.maxLength} characters. We use one production-safe type style.</p>
              {config.text.defaults.length > 0 ? config.text.defaults.map((value) => <button className="text-choice" type="button" key={value} onClick={() => addText(value)}>{value}</button>) : <label className="field-label">Names and special date<input maxLength={config.text.maxLength} placeholder={config.text.placeholder} value={state.elements.find((item) => item.kind === "text")?.value ?? ""} onChange={(event) => addText(event.target.value)} /><small>{state.elements.find((item) => item.kind === "text")?.value.length ?? 0}/{config.text.maxLength} characters</small></label>}
            </div>}
            {tab === "photo" && <div className="option-stack">
              <h2>Your photograph</h2><p>JPG, PNG or WebP · at least {config.photo.minWidth} × {config.photo.minHeight} px · max 10 MB.</p>
              <input ref={fileInput} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} />
              <button className="upload-button" type="button" onClick={() => fileInput.current?.click()}><ImagePlus /><span><b>Upload a high-resolution photo</b><small>{state.elements.filter((item) => item.kind === "photo").length} of {config.photo.maxCount} added</small></span></button>
              {uploadError && <p className="field-error" role="alert">{uploadError}</p>}
              <p className="privacy-note">A lightweight preview is saved in this browser. Production cloud upload will be enabled before public orders.</p>
            </div>}
            {tab === "details" && <div className="option-stack">
              <h2>Handmade details</h2><p>Add up to two of each. Drag details after adding them.</p>
              <div className="decoration-grid">{config.decorations.map((item) => <button type="button" key={item.id} onClick={() => addDecoration(item.id)}><i>{item.symbol}</i><b>{item.name}</b><small>+{formatInr(item.pricePaise)}</small></button>)}</div>
            </div>}
          </div>
        </aside>
      </section>

      {notice && <div className="studio-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice(undefined)}>Dismiss</button></div>}

      <section className="studio-order-bar" aria-label="Design price and order action">
        <div><small>{ownerReview ? "Suggested price · owner review required" : "Live suggested price"}</small><strong>{formatInr(price)}</strong>{ownerReview && <span>Final price confirmed before production</span>}</div>
        <button type="button" onClick={addToCart}><ShoppingBag size={20} />{ownerReview ? "Add for review" : "Add custom design"}</button>
      </section>
    </main>
  );
}
