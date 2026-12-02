import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FlipHorizontal2, ImagePlus, RotateCcw, RotateCw, Undo2, Upload } from 'lucide-react';
import { imageUrl } from '../api/client';

type Aspect = 'original' | '1:1' | '4:3' | '16:9';

interface Settings {
  rotation: number;
  flipX: boolean;
  zoom: number;
  panX: number;
  panY: number;
  aspect: Aspect;
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  background: string;
}

const DEFAULTS: Settings = {
  rotation: 0,
  flipX: false,
  zoom: 1,
  panX: 0,
  panY: 0,
  aspect: '1:1',
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  background: 'transparent',
};

const PRESETS: { name: string; values: Partial<Settings> }[] = [
  { name: 'Normal', values: { brightness: 100, contrast: 100, saturation: 100 } },
  { name: 'Lumineux', values: { brightness: 115, contrast: 105, saturation: 110 } },
  { name: 'Vif', values: { brightness: 105, contrast: 120, saturation: 140 } },
  { name: 'Doux', values: { brightness: 108, contrast: 90, saturation: 85 } },
  { name: 'N&B', values: { brightness: 105, contrast: 115, saturation: 0 } },
];

const BACKGROUNDS = ['transparent', '#ffffff', '#cfeae5', '#fde8e7', '#141414'];
const RATIOS: Record<Exclude<Aspect, 'original'>, number> = { '1:1': 1, '4:3': 4 / 3, '16:9': 16 / 9 };
const MAX_SIZE = 1000;

interface Props {
  /** Image actuelle du produit (URL) — chargée pour être retouchée. */
  initialSrc?: string;
  /** Appelé avec l'image finale (Blob) quand l'utilisateur valide. */
  onExport: (blob: Blob) => Promise<void> | void;
  busy?: boolean;
}

export default function ImageEditor({ initialSrc, onExport, busy }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);

  const set = (patch: Partial<Settings>) => {
    setS((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const load = useCallback((src: string, isNew: boolean) => {
    const image = new Image();
    image.crossOrigin = 'anonymous'; // nécessaire pour pouvoir exporter le canvas
    image.onload = () => {
      setImg(image);
      setError('');
      setS(DEFAULTS);
      setDirty(isNew);
    };
    image.onerror = () => setError('Impossible de charger cette image (CORS ou URL invalide). Importez un fichier.');
    image.src = src;
  }, []);

  useEffect(() => {
    if (initialSrc) load(imageUrl(initialSrc), false);
  }, [initialSrc, load]);

  const handleFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Choisissez un fichier image.');
    const reader = new FileReader();
    reader.onload = () => load(reader.result as string, true);
    reader.readAsDataURL(file);
  };

  // Rendu du canvas à chaque changement de réglage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;

    const rotated = s.rotation % 180 !== 0;
    const srcW = rotated ? img.naturalHeight : img.naturalWidth;
    const srcH = rotated ? img.naturalWidth : img.naturalHeight;
    const ratio = s.aspect === 'original' ? srcW / srcH : RATIOS[s.aspect];

    let outW = ratio >= 1 ? MAX_SIZE : Math.round(MAX_SIZE * ratio);
    let outH = ratio >= 1 ? Math.round(MAX_SIZE / ratio) : MAX_SIZE;
    if (s.aspect === 'original' && Math.max(srcW, srcH) < MAX_SIZE) {
      outW = srcW;
      outH = srcH;
    }
    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, outW, outH);
    if (s.background !== 'transparent') {
      ctx.fillStyle = s.background;
      ctx.fillRect(0, 0, outW, outH);
    }

    // "cover" : l'image remplit le cadre, puis zoom + déplacement
    const scale = Math.max(outW / srcW, outH / srcH) * s.zoom;
    const drawnW = srcW * scale;
    const drawnH = srcH * scale;
    const offsetX = ((drawnW - outW) / 2) * s.panX;
    const offsetY = ((drawnH - outH) / 2) * s.panY;

    ctx.save();
    ctx.filter = `brightness(${s.brightness}%) contrast(${s.contrast}%) saturate(${s.saturation}%) blur(${s.blur}px)`;
    ctx.translate(outW / 2 - offsetX, outH / 2 - offsetY);
    ctx.rotate((s.rotation * Math.PI) / 180);
    ctx.scale(s.flipX ? -scale : scale, scale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();
  }, [img, s]);

  const exportImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const type = s.background === 'transparent' ? 'image/png' : 'image/jpeg';
    try {
      canvas.toBlob(
        async (blob) => {
          if (!blob) return setError('Export impossible');
          await onExport(blob);
          setDirty(false);
        },
        type,
        0.9
      );
    } catch {
      setError('Cette image distante ne peut pas être exportée (CORS). Importez le fichier depuis votre ordinateur.');
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files?.[0]);
  };

  const slider = (key: keyof Settings, label: string, min: number, max: number, step = 1, unit = '%') => (
    <label className="slider">
      <div>
        <span>{label}</span>
        <span>
          {s[key] as number}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={s[key] as number}
        onChange={(e: ChangeEvent<HTMLInputElement>) => set({ [key]: Number(e.target.value) } as Partial<Settings>)}
      />
    </label>
  );

  return (
    <div className="editor" data-testid="image-editor">
      <div className="editor__stage" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
        {img ? (
          <canvas ref={canvasRef} aria-label="Aperçu de l'image" />
        ) : (
          <div className="editor__drop" onClick={() => fileRef.current?.click()}>
            <ImagePlus size={42} />
            <strong>Glissez une image ici</strong>
            <span>ou cliquez pour choisir un fichier (JPG, PNG, WEBP — 5 Mo max.)</span>
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          data-testid="image-input"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>

      <div className="editor__controls">
        {error && <div className="alert">{error}</div>}
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> {img ? 'Changer' : 'Importer'}
          </button>
          <button type="button" className="icon-btn icon-btn--sm" title="Rotation gauche" aria-label="Rotation gauche" disabled={!img} onClick={() => set({ rotation: (s.rotation + 270) % 360 })}>
            <RotateCcw size={16} />
          </button>
          <button type="button" className="icon-btn icon-btn--sm" title="Rotation droite" aria-label="Rotation droite" disabled={!img} onClick={() => set({ rotation: (s.rotation + 90) % 360 })}>
            <RotateCw size={16} />
          </button>
          <button type="button" className="icon-btn icon-btn--sm" title="Miroir" aria-label="Miroir" disabled={!img} onClick={() => set({ flipX: !s.flipX })}>
            <FlipHorizontal2 size={16} />
          </button>
          <button type="button" className="icon-btn icon-btn--sm" title="Réinitialiser" aria-label="Réinitialiser" disabled={!img} onClick={() => set(DEFAULTS)}>
            <Undo2 size={16} />
          </button>
        </div>

        {img && (
          <>
            <div>
              <div className="field">
                <label>Recadrage</label>
              </div>
              <div className="seg">
                {(['1:1', '4:3', '16:9', 'original'] as Aspect[]).map((a) => (
                  <button type="button" key={a} className={s.aspect === a ? 'active' : ''} onClick={() => set({ aspect: a, panX: 0, panY: 0 })}>
                    {a === 'original' ? 'Original' : a}
                  </button>
                ))}
              </div>
            </div>
            {slider('zoom', 'Zoom', 1, 3, 0.05, '×')}
            {slider('panX', 'Position horizontale', -1, 1, 0.05, '')}
            {slider('panY', 'Position verticale', -1, 1, 0.05, '')}
            <div>
              <div className="field">
                <label>Filtres</label>
              </div>
              <div className="seg">
                {PRESETS.map((p) => (
                  <button type="button" key={p.name} onClick={() => set(p.values)}>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
            {slider('brightness', 'Luminosité', 50, 150)}
            {slider('contrast', 'Contraste', 50, 150)}
            {slider('saturation', 'Saturation', 0, 200)}
            {slider('blur', 'Flou', 0, 10, 0.5, 'px')}
            <div className="row">
              <span className="field">
                <label>Fond</label>
              </span>
              {BACKGROUNDS.map((bg) => (
                <button
                  type="button"
                  key={bg}
                  aria-label={`Fond ${bg}`}
                  className={`swatch${s.background === bg ? ' active' : ''}`}
                  style={{
                    background:
                      bg === 'transparent' ? 'repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0 / 10px 10px' : bg,
                  }}
                  onClick={() => set({ background: bg })}
                />
              ))}
            </div>
            <button type="button" className="btn btn--primary" onClick={exportImage} disabled={busy || !dirty}>
              {busy ? 'Envoi…' : dirty ? "Appliquer et enregistrer l'image" : 'Aucune modification'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
