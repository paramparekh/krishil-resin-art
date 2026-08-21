import { useEffect, useMemo, useState } from "react";
import { Circle, Group, Image as KonvaImage, Layer, Rect, Stage, Text } from "react-konva";
import { customizerConfigs } from "./config";
import type { DesignElement, DesignState } from "./types";

function useHtmlImage(source?: string) {
  const [image, setImage] = useState<HTMLImageElement>();
  useEffect(() => {
    if (!source) {
      setImage(undefined);
      return;
    }
    const next = new window.Image();
    next.onload = () => setImage(next);
    next.src = source;
  }, [source]);
  return image;
}

function PhotoElement({ element, selected, onSelect, onMove }: {
  element: DesignElement;
  selected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
}) {
  const image = useHtmlImage(element.value);
  return (
    <Group
      x={element.x}
      y={element.y}
      draggable={!element.locked}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(event) => onMove(event.target.x(), event.target.y())}
    >
      <Rect width={element.width} height={element.height} fill="#eee5dd" cornerRadius={12} />
      {image && <KonvaImage image={image} width={element.width} height={element.height} cornerRadius={12} />}
      {selected && <Rect width={element.width} height={element.height} stroke="#7a2944" strokeWidth={5} dash={[10, 7]} cornerRadius={12} />}
    </Group>
  );
}

export function StudioCanvas({ state, onSelect, onMove }: {
  state: DesignState;
  onSelect: (id?: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}) {
  const config = customizerConfigs[state.productType];
  const template = config.templates.find((item) => item.id === state.templateId) ?? config.templates[0];
  const palette = config.palettes.find((item) => item.id === state.paletteId) ?? config.palettes[0];
  const [availableWidth, setAvailableWidth] = useState(520);
  const scale = Math.min(1, availableWidth / template.canvas.width);
  const ref = (node: HTMLDivElement | null) => {
    if (node && node.clientWidth !== availableWidth) setAvailableWidth(node.clientWidth);
  };
  const gradient = useMemo(() => [0, palette.colors[0], 0.55, palette.colors[1], 1, palette.colors[2]], [palette]);

  return (
    <div className="studio-canvas-wrap" ref={ref} aria-label="Live handmade product preview">
      <Stage
        width={template.canvas.width * scale}
        height={template.canvas.height * scale}
        scaleX={scale}
        scaleY={scale}
        onMouseDown={(event) => event.target === event.target.getStage() && onSelect(undefined)}
        onTouchStart={(event) => event.target === event.target.getStage() && onSelect(undefined)}
      >
        <Layer>
          <Rect
            width={template.canvas.width}
            height={template.canvas.height}
            cornerRadius={template.canvas.shape === "portrait" ? 42 : 30}
            fillLinearGradientStartPoint={{ x: 0, y: 0 }}
            fillLinearGradientEndPoint={{ x: template.canvas.width, y: template.canvas.height }}
            fillLinearGradientColorStops={gradient}
            shadowColor="#3a1722"
            shadowBlur={22}
            shadowOpacity={0.2}
          />
          {template.lockedZones.map((zone) => (
            <Group key={zone.id}>
              <Rect {...zone} fill="rgba(255,255,255,.10)" stroke="rgba(255,255,255,.58)" dash={[9, 7]} cornerRadius={18} />
              {state.elements.length === 0 && (
                <Text x={zone.x + 8} y={zone.y + zone.height / 2 - 8} width={zone.width - 16} text={zone.label} align="center" fontSize={15} fill="rgba(35,25,28,.66)" />
              )}
            </Group>
          ))}
          {state.elements.map((element) => {
            if (element.kind === "photo") {
              return <PhotoElement key={element.id} element={element} selected={state.selectedElementId === element.id} onSelect={() => onSelect(element.id)} onMove={(x, y) => onMove(element.id, x, y)} />;
            }
            if (element.kind === "decoration") {
              const symbol = config.decorations.find((item) => item.id === element.value)?.symbol ?? "✦";
              return (
                <Text
                  key={element.id}
                  {...element}
                  text={symbol}
                  fontSize={46}
                  fill="#fff9e9"
                  shadowColor="#6b3d2f"
                  shadowBlur={4}
                  draggable
                  onClick={() => onSelect(element.id)}
                  onTap={() => onSelect(element.id)}
                  onDragEnd={(event) => onMove(element.id, event.target.x(), event.target.y())}
                  stroke={state.selectedElementId === element.id ? "#7a2944" : undefined}
                  strokeWidth={state.selectedElementId === element.id ? 1 : 0}
                />
              );
            }
            return (
              <Text
                key={element.id}
                {...element}
                text={element.value}
                fontFamily="Georgia"
                fontSize={state.productType === "mantra-frame" ? 30 : 25}
                fill="#32161e"
                align="center"
                verticalAlign="middle"
                draggable
                onClick={() => onSelect(element.id)}
                onTap={() => onSelect(element.id)}
                onDragEnd={(event) => onMove(element.id, event.target.x(), event.target.y())}
                stroke={state.selectedElementId === element.id ? "#fff" : undefined}
                strokeWidth={state.selectedElementId === element.id ? 1 : 0}
              />
            );
          })}
          <Circle x={template.canvas.width - 26} y={template.canvas.height - 25} radius={9} fill="rgba(255,255,255,.75)" />
        </Layer>
      </Stage>
    </div>
  );
}
