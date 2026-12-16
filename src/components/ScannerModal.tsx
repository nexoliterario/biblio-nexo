import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crop,
  Loader2,
  Search,
  Sparkles,
  Upload,
  X,
  BookOpen,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import type { BookDisplayMode } from '../types/book';
import { warpBookCover, type Point2D } from '../utils/perspectiveWarp';
import {
  analyzeBookCoverWithGemini,
  extractBackCoverSynopsisWithGemini,
  searchBooksWithNexoPriority,
  type RecognizedBookMetadata,
} from '../services/bookRecognition';

type Step = 'capture' | 'crop' | 'details';

const DEFAULT_CORNERS: [Point2D, Point2D, Point2D, Point2D] = [
  { x: 0.14, y: 0.1 },
  { x: 0.86, y: 0.1 },
  { x: 0.86, y: 0.9 },
  { x: 0.14, y: 0.9 },
];

export function ScannerModal() {
  const isOpen = useLibraryStore((s) => s.isScannerOpen);
  const setOpen = useLibraryStore((s) => s.setScannerOpen);
  const addBook = useLibraryStore((s) => s.addBook);
  const nexoCatalog = useLibraryStore((s) => s.nexoCatalog);
  const geminiApiKey = useLibraryStore((s) => s.geminiApiKey);
  const setSettingsOpen = useLibraryStore((s) => s.setSettingsOpen);

  const [step, setStep] = useState<Step>('capture');
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [corners, setCorners] = useState<[Point2D, Point2D, Point2D, Point2D]>(DEFAULT_CORNERS);
  const [draggingCorner, setDraggingCorner] = useState<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const rawImgRef = useRef<HTMLImageElement>(null);

  const [coverDataUrl, setCoverDataUrl] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [pageCount, setPageCount] = useState(280);
  const [isbn, setIsbn] = useState('');
  const [spineColor, setSpineColor] = useState('#2d221c');
  const [accentColor, setAccentColor] = useState('#F5D000');
  const [textColor, setTextColor] = useState('#f5efe6');
  const [sprayedEdgeColor, setSprayedEdgeColor] = useState('');
  const [shelfIndex, setShelfIndex] = useState(0);
  const [displayMode, setDisplayMode] = useState<BookDisplayMode>('spine');
  const [nexoId, setNexoId] = useState<string | undefined>(undefined);
  const [isNexoEdition, setIsNexoEdition] = useState(false);
  const [storeUrl, setStoreUrl] = useState<string | undefined>(undefined);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisNote, setAnalysisNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<RecognizedBookMetadata[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReadingBack, setIsReadingBack] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) stopCamera();
    return () => stopCamera();
  }, [isOpen]);

  const resetForm = () => {
    stopCamera();
    setStep('capture');
    setRawImageUrl(null);
    setCorners(DEFAULT_CORNERS);
    setCoverDataUrl('');
    setTitle('');
    setAuthor('');
    setPublisher('');
    setSynopsis('');
    setPageCount(280);
    setIsbn('');
    setSpineColor('#2d221c');
    setAccentColor('#F5D000');
    setTextColor('#f5efe6');
    setSprayedEdgeColor('');
    setAnalysisNote('');
    setSearchQuery('');
    setSearchResults([]);
    setCameraError('');
    setNexoId(undefined);
    setIsNexoEdition(false);
    setStoreUrl(undefined);
  };

  const handleClose = () => {
    resetForm();
    setOpen(false);
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(
        'No pudimos acceder a la cámara. Podés subir una foto directamente desde tu dispositivo.'
      );
    }
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    setRawImageUrl(dataUrl);
    setCorners(DEFAULT_CORNERS);
    setStep('crop');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      if (result) {
        stopCamera();
        setRawImageUrl(result);
        setCorners(DEFAULT_CORNERS);
        setStep('crop');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingCorner === null || !cropContainerRef.current) return;
    const rect = cropContainerRef.current.getBoundingClientRect();
    const x = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    setCorners((prev) => {
      const next = [...prev] as [Point2D, Point2D, Point2D, Point2D];
      next[draggingCorner] = { x, y };
      return next;
    });
  };

  const handleRectifyAndAnalyze = async () => {
    if (!rawImgRef.current) return;
    const { dataUrl, palette } = warpBookCover(rawImgRef.current, corners);
    setCoverDataUrl(dataUrl);
    setSpineColor(palette.spineColor);
    setAccentColor(palette.accentColor);
    setTextColor(palette.textColor);
    setStep('details');

    if (geminiApiKey.trim()) {
      setIsAnalyzing(true);
      setAnalysisNote('Analizando portada con Gemini y buscando sinopsis...');
      try {
        const meta = await analyzeBookCoverWithGemini(dataUrl, geminiApiKey);
        if (meta.title) setTitle(meta.title);
        if (meta.author) setAuthor(meta.author);
        if (meta.publisher) setPublisher(meta.publisher);
        if (meta.synopsis) setSynopsis(meta.synopsis);
        if (meta.pageCount) setPageCount(meta.pageCount);
        if (meta.isbn) setIsbn(meta.isbn);
        if (meta.spineColor) setSpineColor(meta.spineColor);
        if (meta.accentColor) setAccentColor(meta.accentColor);
        if (meta.textColor) setTextColor(meta.textColor);
        if (meta.isNexoEdition) {
          setIsNexoEdition(true);
          setNexoId(meta.nexoId);
          setStoreUrl(meta.storeUrl);
          setAnalysisNote('¡Libro reconocido del Catálogo Oficial de Nexo Editorial!');
        } else {
          setAnalysisNote('¡Libro reconocido automáticamente!');
        }
      } catch (err) {
        setAnalysisNote(
          err instanceof Error
            ? `No se pudo analizar con Gemini: ${err.message}. Buscalo abajo en Google Books.`
            : 'Error al analizar con Gemini. Buscalo abajo en Google Books.'
        );
      } finally {
        setIsAnalyzing(false);
      }
    } else {
      setAnalysisNote(
        'Portada enderezada y colores del lomo extraídos. Buscá el título abajo para autocompletar la sinopsis (o agregá tu API key de Gemini en Ajustes).'
      );
    }
  };

  const handleGoogleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = searchQuery.trim() || `${title} ${author}`.trim();
    if (!q) return;
    setIsSearching(true);
    try {
      const results = await searchBooksWithNexoPriority(q, nexoCatalog);
      setSearchResults(results);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const applySearchResult = (item: RecognizedBookMetadata) => {
    setTitle(item.title);
    setAuthor(item.author);
    if (item.publisher) setPublisher(item.publisher);
    if (item.synopsis) setSynopsis(item.synopsis);
    if (item.pageCount) setPageCount(item.pageCount);
    if (item.isbn) setIsbn(item.isbn);
    setIsNexoEdition(Boolean(item.isNexoEdition));
    setNexoId(item.nexoId);
    setStoreUrl(item.storeUrl);
    setSearchResults([]);
  };

  const handleBackCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !geminiApiKey.trim()) return;
    setIsReadingBack(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const text = await extractBackCoverSynopsisWithGemini(
          ev.target?.result as string,
          geminiApiKey
        );
        if (text) setSynopsis(text);
      } catch {
        // ignore
      } finally {
        setIsReadingBack(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addBook({
      title: title.trim(),
      author: author.trim() || 'Autor desconocido',
      publisher: publisher.trim(),
      synopsis: synopsis.trim() || 'Sinopsis pendiente.',
      pageCount: Math.max(40, Number(pageCount) || 260),
      isbn: isbn.trim(),
      coverDataUrl,
      spineColor,
      accentColor,
      textColor,
      sprayedEdgeColor: sprayedEdgeColor || undefined,
      readingStatus: 'unread',
      rating: 0,
      notes: '',
      shelfIndex,
      displayMode,
      nexoId,
      isNexoEdition,
      storeUrl,
    });
    handleClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto nexo-card-cream text-[#1C1C22]">
        {/* Nexo Purple Hero-style Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#901D78] nexo-chevron-bg text-white border-b-2 border-[#0D0D0F]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
              {step === 'capture' && 'PASO 1 DE 3 · CAPTURAR PORTADA'}
              {step === 'crop' && 'PASO 2 DE 3 · CORREGIR PERSPECTIVA'}
              {step === 'details' && 'PASO 3 DE 3 · SINOPSIS Y MODELO 3D'}
            </div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight leading-none">
              Escanear libro físico
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: CAPTURE */}
        {step === 'capture' && (
          <div className="p-5 sm:p-6 space-y-5">
            {cameraActive ? (
              <div className="relative rounded-[12px] overflow-hidden bg-[#0D0D0F] aspect-[3/4] max-h-[55vh] mx-auto border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F]">
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-8 border-2 border-dashed border-[#F5D000] rounded-lg pointer-events-none flex items-end justify-center pb-3">
                  <span className="font-mono-nexo text-[11px] bg-[#0D0D0F]/90 text-[#F5D000] px-3 py-1 rounded-[4px]">
                    ENCUADRÁ LA PORTADA DENTRO DEL MARCO
                  </span>
                </div>
                <div className="absolute bottom-4 inset-x-0 flex justify-center gap-3">
                  <button
                    onClick={stopCamera}
                    className="nexo-btn bg-white text-[#0D0D0F] px-4 py-2 text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={captureFromVideo}
                    className="nexo-btn nexo-btn-yellow px-5 py-2 text-sm flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capturar portada
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={startCamera}
                  className="nexo-card-dark p-7 text-left hover:-translate-y-0.5 transition flex flex-col gap-3 cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-[8px] bg-[#F5D000] text-[#0D0D0F] border-2 border-[#0D0D0F] flex items-center justify-center">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-mono-nexo text-[10px] uppercase tracking-widest text-[#F5D000]">
                      EN VIVO
                    </span>
                    <p className="font-display text-xl font-bold text-white mt-0.5">Usar cámara</p>
                    <p className="text-xs text-white/75 mt-1">
                      Apuntá a la tapa de tu libro físico y creá el asset 3D al instante.
                    </p>
                  </div>
                </button>

                <label className="nexo-card p-7 text-left hover:-translate-y-0.5 transition flex flex-col gap-3 cursor-pointer">
                  <div className="w-12 h-12 rounded-[8px] bg-[#901D78] text-white border-2 border-[#0D0D0F] flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-mono-nexo text-[10px] uppercase tracking-widest text-[#901D78]">
                      GALERÍA
                    </span>
                    <p className="font-display text-xl font-bold text-[#0D0D0F] mt-0.5">
                      Subir foto de portada
                    </p>
                    <p className="text-xs text-[#5A5A66] mt-1">
                      Elegí una imagen JPG, PNG o WebP desde tu computadora o celular.
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {cameraError && (
              <p className="text-xs font-medium text-[#901D78] bg-[#F7EAF4] border-2 border-[#901D78] rounded-[8px] px-4 py-2.5">
                {cameraError}
              </p>
            )}

            <div className="flex items-center justify-between text-xs bg-white rounded-[10px] px-4 py-3 border-2 border-[#0D0D0F]">
              <div className="flex items-center gap-2 text-[#1C1C22]">
                <Sparkles className="w-4 h-4 text-[#901D78] shrink-0" />
                <span>
                  {geminiApiKey
                    ? 'Reconocimiento automático con Gemini 2.5 Flash activo.'
                    : 'Tip: Podés agregar tu API key de Gemini en Ajustes para detectar título, autor y sinopsis automáticamente.'}
                </span>
              </div>
              {!geminiApiKey && (
                <button
                  onClick={() => {
                    handleClose();
                    setSettingsOpen(true);
                  }}
                  className="font-display font-bold text-[#901D78] hover:underline shrink-0 ml-3 cursor-pointer"
                >
                  Configurar
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: 4-CORNER PERSPECTIVE CROP */}
        {step === 'crop' && rawImageUrl && (
          <div className="p-5 sm:p-6 space-y-4">
            <p className="text-sm text-[#1C1C22]">
              Arrastrá las <strong className="text-[#901D78]">4 esquinas amarillas</strong> sobre
              los vértices de la portada. La app enderezará la perspectiva para generar la textura
              3D.
            </p>

            <div
              ref={cropContainerRef}
              onPointerMove={handlePointerMove}
              onPointerUp={() => setDraggingCorner(null)}
              onPointerLeave={() => setDraggingCorner(null)}
              className="relative mx-auto w-fit max-w-full select-none touch-none rounded-[10px] overflow-hidden border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F] bg-[#0D0D0F]"
            >
              <img
                ref={rawImgRef}
                src={rawImageUrl}
                alt="Portada capturada"
                className="max-h-[50vh] w-auto block pointer-events-none"
              />

              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <polygon
                  points={corners.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                  fill="rgba(144, 29, 120, 0.2)"
                  stroke="#F5D000"
                  strokeWidth="0.7"
                />
              </svg>

              {corners.map((pt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.target as HTMLElement).setPointerCapture(e.pointerId);
                    setDraggingCorner(idx);
                  }}
                  style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#F5D000] border-2 border-[#0D0D0F] shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-110 transition-transform"
                  aria-label={`Esquina ${idx + 1}`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#0D0D0F]" />
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep('capture')}
                className="nexo-btn bg-white text-[#0D0D0F] px-4 py-2 text-xs"
              >
                Volver a capturar
              </button>
              <button
                type="button"
                onClick={handleRectifyAndAnalyze}
                className="nexo-btn nexo-btn-yellow px-5 py-2.5 text-sm flex items-center gap-2"
              >
                <Crop className="w-4 h-4" />
                Enderezar portada y continuar
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: METADATA & SYNOPSIS */}
        {step === 'details' && (
          <form onSubmit={handleSaveBook} className="p-5 sm:p-6 space-y-5">
            {isAnalyzing && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-[8px] bg-[#F7EAF4] border-2 border-[#901D78] text-[#6D145B] text-sm font-medium">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{analysisNote}</span>
              </div>
            )}

            {!isAnalyzing && analysisNote && (
              <div className="text-xs text-[#1C1C22] bg-white border-2 border-[#0D0D0F] rounded-[8px] px-4 py-2.5">
                {analysisNote}
              </div>
            )}

            {/* Quick Google Books lookup */}
            <div className="space-y-2">
              <label className="font-mono-nexo text-[11px] font-bold text-[#901D78] uppercase tracking-[0.09em]">
                Buscar en Catálogo Nexo y Google Books
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleGoogleSearch();
                    }
                  }}
                  placeholder="Ej: Los días del venado Liliana Bodoc, o ISBN..."
                  className="flex-1 rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3.5 py-2 text-sm text-[#1C1C22] placeholder:text-[#5A5A66]/70 focus:outline-none focus:border-[#901D78]"
                />
                <button
                  type="button"
                  onClick={() => handleGoogleSearch()}
                  disabled={isSearching}
                  className="nexo-btn nexo-btn-dark px-4 py-2 text-xs flex items-center gap-1.5"
                >
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4 text-[#F5D000]" />
                  )}
                  Buscar
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="rounded-[10px] border-2 border-[#0D0D0F] bg-white divide-y divide-[#0D0D0F]/10 max-h-44 overflow-y-auto shadow-[3px_3px_0_#0D0D0F]">
                  {searchResults.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applySearchResult(item)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[#F7EAF4] transition flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-display font-bold text-[#0D0D0F] truncate">
                          {item.isNexoEdition && (
                            <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded-[3px] bg-[#901D78] text-white font-mono-nexo text-[9px] uppercase align-middle">
                              NEXO
                            </span>
                          )}
                          {item.title}
                        </p>
                        <p className="text-xs text-[#5A5A66] truncate">
                          {item.author} · {item.pageCount} págs.
                          {item.synopsis ? ' · Con sinopsis' : ''}
                        </p>
                      </div>
                      <span className="font-mono-nexo text-[11px] font-bold text-[#901D78] shrink-0 mt-0.5">
                        USAR
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-5">
              {/* Preview */}
              <div className="space-y-3">
                <div className="aspect-[2/3] rounded-[8px] overflow-hidden border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F] bg-[#0D0D0F]">
                  {coverDataUrl && (
                    <img
                      src={coverDataUrl}
                      alt="Portada rectificada"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="space-y-2 text-xs bg-white p-2.5 rounded-[8px] border-2 border-[#0D0D0F]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A5A66] font-medium">Lomo</span>
                    <input
                      type="color"
                      value={spineColor}
                      onChange={(e) => setSpineColor(e.target.value)}
                      className="w-7 h-6 rounded border border-[#0D0D0F] bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A5A66] font-medium">Detalle</span>
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-7 h-6 rounded border border-[#0D0D0F] bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A5A66] font-medium">Cantos</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={sprayedEdgeColor || '#efe6d5'}
                        onChange={(e) => setSprayedEdgeColor(e.target.value)}
                        className="w-7 h-6 rounded border border-[#0D0D0F] bg-transparent cursor-pointer"
                      />
                      {sprayedEdgeColor && (
                        <button
                          type="button"
                          onClick={() => setSprayedEdgeColor('')}
                          className="text-xs text-[#901D78] font-bold"
                          title="Volver a papel natural"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Fields */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Título *
                    </label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Nombre del libro"
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    />
                  </div>
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Autor/a
                    </label>
                    <input
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="Nombre del autor"
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Páginas
                    </label>
                    <input
                      type="number"
                      min={40}
                      max={1500}
                      value={pageCount}
                      onChange={(e) => setPageCount(Number(e.target.value))}
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    />
                  </div>
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Estante
                    </label>
                    <select
                      value={shelfIndex}
                      onChange={(e) => setShelfIndex(Number(e.target.value))}
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    >
                      <option value={0}>Estante 1 (Arriba)</option>
                      <option value={1}>Estante 2</option>
                      <option value={2}>Estante 3</option>
                      <option value={3}>Estante 4 (Abajo)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Posición
                    </label>
                    <select
                      value={displayMode}
                      onChange={(e) => setDisplayMode(e.target.value as BookDisplayMode)}
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    >
                      <option value="spine">De lomo</option>
                      <option value="front">Exhibición</option>
                      <option value="stacked">Apilado</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66]">
                      Sinopsis
                    </label>
                    {geminiApiKey && (
                      <label className="text-xs font-display font-bold text-[#901D78] hover:underline cursor-pointer flex items-center gap-1">
                        {isReadingBack ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <BookOpen className="w-3 h-3" />
                        )}
                        Escanear contratapa
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleBackCoverUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    value={synopsis}
                    onChange={(e) => setSynopsis(e.target.value)}
                    placeholder="Pegá o buscá la sinopsis del libro..."
                    className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78] resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t-2 border-[#0D0D0F]/15">
              <button
                type="button"
                onClick={() => setStep('crop')}
                className="nexo-btn bg-white text-[#0D0D0F] px-4 py-2 text-xs"
              >
                Reajustar recorte
              </button>
              <button
                type="submit"
                className="nexo-btn nexo-btn-primary px-5 py-2.5 text-sm flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                Agregar modelo 3D a BiblioNexo
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
