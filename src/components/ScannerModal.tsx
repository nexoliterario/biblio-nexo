import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Crop,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import type { BookDisplayMode } from '../types/book';
import { warpBookCover, type Point2D } from '../utils/perspectiveWarp';
import {
  analyzeBookFacesWithGemini,
  analyzeBookFacesWithLocalOcr,
  searchBooksWithNexoPriority,
  type RecognizedBookMetadata,
} from '../services/bookRecognition';

type Step = 'capture' | 'crop' | 'details';
type BookFace = 'front' | 'spine' | 'back';

const COVER_CORNERS: [Point2D, Point2D, Point2D, Point2D] = [
  { x: 0.14, y: 0.08 },
  { x: 0.86, y: 0.08 },
  { x: 0.86, y: 0.92 },
  { x: 0.14, y: 0.92 },
];

const SPINE_CORNERS: [Point2D, Point2D, Point2D, Point2D] = [
  { x: 0.37, y: 0.06 },
  { x: 0.63, y: 0.06 },
  { x: 0.63, y: 0.94 },
  { x: 0.37, y: 0.94 },
];

const FACE_META: Record<
  BookFace,
  { label: string; tag: string; hint: string; width: number; height: number }
> = {
  front: {
    label: 'Portada',
    tag: 'OBLIGATORIA',
    hint: 'Textura frontal + título y autor',
    width: 512,
    height: 768,
  },
  spine: {
    label: 'Lomo real',
    tag: 'OPCIONAL · 3D',
    hint: 'Tu lomo físico real en el estante',
    width: 180,
    height: 768,
  },
  back: {
    label: 'Contratapa',
    tag: 'OPCIONAL · SINOPSIS',
    hint: 'Transcribe la sinopsis + detecta ISBN',
    width: 512,
    height: 768,
  },
};

export function ScannerModal() {
  const isOpen = useLibraryStore((s) => s.isScannerOpen);
  const setOpen = useLibraryStore((s) => s.setScannerOpen);
  const addBook = useLibraryStore((s) => s.addBook);
  const nexoCatalog = useLibraryStore((s) => s.nexoCatalog);
  const geminiApiKey = useLibraryStore((s) => s.geminiApiKey);
  const setSettingsOpen = useLibraryStore((s) => s.setSettingsOpen);

  const [step, setStep] = useState<Step>('capture');
  const [activeFace, setActiveFace] = useState<BookFace>('front');
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [corners, setCorners] = useState<[Point2D, Point2D, Point2D, Point2D]>(COVER_CORNERS);
  const [draggingCorner, setDraggingCorner] = useState<number | null>(null);

  // Rectified 3-face textures
  const [coverDataUrl, setCoverDataUrl] = useState('');
  const [spineDataUrl, setSpineDataUrl] = useState('');
  const [backCoverDataUrl, setBackCoverDataUrl] = useState('');

  // Live camera
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const rawImgRef = useRef<HTMLImageElement>(null);

  // Book metadata
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [pageCount, setPageCount] = useState(260);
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

  // OCR / Gemini analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisNote, setAnalysisNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<RecognizedBookMetadata[]>([]);
  const [isSearching, setIsSearching] = useState(false);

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
    setActiveFace('front');
    setRawImageUrl(null);
    setCorners(COVER_CORNERS);
    setCoverDataUrl('');
    setSpineDataUrl('');
    setBackCoverDataUrl('');
    setTitle('');
    setAuthor('');
    setPublisher('');
    setSynopsis('');
    setPageCount(260);
    setIsbn('');
    setSpineColor('#2d221c');
    setAccentColor('#F5D000');
    setTextColor('#f5efe6');
    setSprayedEdgeColor('');
    setAnalysisNote('');
    setAnalysisProgress(0);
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

  const startCameraForFace = async (face: BookFace) => {
    setActiveFace(face);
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
        'No pudimos acceder a la cámara en vivo. Usá "Subir foto" para abrir la cámara nativa o galería.'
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
    setCorners(activeFace === 'spine' ? SPINE_CORNERS : COVER_CORNERS);
    setStep('crop');
  };

  const handleFileUploadForFace = (face: BookFace, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      if (result) {
        stopCamera();
        setActiveFace(face);
        setRawImageUrl(result);
        setCorners(face === 'spine' ? SPINE_CORNERS : COVER_CORNERS);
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

  const handleConfirmCrop = () => {
    if (!rawImgRef.current) return;
    const spec = FACE_META[activeFace];
    const { dataUrl, palette } = warpBookCover(
      rawImgRef.current,
      corners,
      spec.width,
      spec.height
    );

    if (activeFace === 'front') {
      setCoverDataUrl(dataUrl);
      setSpineColor(palette.spineColor);
      setAccentColor(palette.accentColor);
      setTextColor(palette.textColor);
    } else if (activeFace === 'spine') {
      setSpineDataUrl(dataUrl);
    } else {
      setBackCoverDataUrl(dataUrl);
    }

    setRawImageUrl(null);
    setStep('capture');
  };

  const handleAnalyzeAllFaces = async () => {
    if (!coverDataUrl) return;
    setStep('details');
    setIsAnalyzing(true);
    setAnalysisProgress(10);

    try {
      let meta: RecognizedBookMetadata;

      if (geminiApiKey.trim()) {
        setAnalysisNote('Analizando portada, lomo y contratapa con Gemini 2.5 Flash...');
        setAnalysisProgress(45);
        meta = await analyzeBookFacesWithGemini({
          frontDataUrl: coverDataUrl,
          spineDataUrl: spineDataUrl || undefined,
          backDataUrl: backCoverDataUrl || undefined,
          apiKey: geminiApiKey,
          catalog: nexoCatalog,
        });
        setAnalysisProgress(100);
      } else {
        setAnalysisNote('Analizando tus fotos con OCR local gratuito en español...');
        meta = await analyzeBookFacesWithLocalOcr({
          frontDataUrl: coverDataUrl,
          spineDataUrl: spineDataUrl || undefined,
          backDataUrl: backCoverDataUrl || undefined,
          catalog: nexoCatalog,
          onProgress: (status, pct) => {
            setAnalysisNote(status);
            setAnalysisProgress(pct);
          },
        });
      }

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
      } else if (backCoverDataUrl && meta.synopsis) {
        setAnalysisNote('¡Sinopsis transcrita de la contratapa y datos listos para revisar!');
      } else if (meta.title) {
        setAnalysisNote('Datos detectados automáticamente. Revisalos o ajustalos antes de guardar.');
      } else {
        setAnalysisNote(
          'Texturas 3D listas. Buscá el título abajo para autocompletar los datos del catálogo.'
        );
      }
    } catch (err) {
      setAnalysisNote(
        err instanceof Error
          ? `No se pudo completar el análisis automático: ${err.message}. Buscalo abajo en el catálogo.`
          : 'No se pudo completar el análisis automático. Buscalo abajo en el catálogo.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCatalogSearch = async (e?: React.FormEvent) => {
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
    if (item.synopsis && (!synopsis.trim() || synopsis.length < 40)) {
      setSynopsis(item.synopsis);
    }
    if (item.pageCount) setPageCount(item.pageCount);
    if (item.isbn) setIsbn(item.isbn);
    setIsNexoEdition(Boolean(item.isNexoEdition));
    setNexoId(item.nexoId);
    setStoreUrl(item.storeUrl);
    setSearchResults([]);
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
      spineDataUrl: spineDataUrl || undefined,
      backCoverDataUrl: backCoverDataUrl || undefined,
      spineColor,
      accentColor,
      textColor,
      sprayedEdgeColor: sprayedEdgeColor || undefined,
      readingStatus: 'unread',
      rating: 0,
      notes: '',
      review: '',
      shelfIndex,
      displayMode,
      nexoId,
      isNexoEdition,
      storeUrl,
    });
    handleClose();
  };

  const getFaceUrl = (face: BookFace) =>
    face === 'front' ? coverDataUrl : face === 'spine' ? spineDataUrl : backCoverDataUrl;

  const clearFace = (face: BookFace) => {
    if (face === 'front') setCoverDataUrl('');
    else if (face === 'spine') setSpineDataUrl('');
    else setBackCoverDataUrl('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/75 backdrop-blur-sm p-2.5 sm:p-5">
      <div className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto nexo-card-cream text-[#1C1C22]">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#901D78] nexo-chevron-bg text-white border-b-2 border-[#0D0D0F]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
              {step === 'capture' && 'PASO 1 DE 3 · ESCANEAR PORTADA, LOMO Y CONTRATAPA'}
              {step === 'crop' && `PASO 2 DE 3 · RECORTAR ${FACE_META[activeFace].label.toUpperCase()}`}
              {step === 'details' && 'PASO 3 DE 3 · DATOS, SINOPSIS Y MODELO 3D'}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight leading-none">
              Escáner 3D de libro físico
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: 3-FACE CAPTURE HUB */}
        {step === 'capture' && (
          <div className="p-4 sm:p-6 space-y-5">
            {cameraActive ? (
              <div className="relative rounded-[12px] overflow-hidden bg-[#0D0D0F] aspect-[3/4] max-h-[56dvh] mx-auto border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F]">
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                <div
                  className={`absolute border-2 border-dashed border-[#F5D000] rounded-lg pointer-events-none flex items-end justify-center pb-3 ${
                    activeFace === 'spine' ? 'inset-y-6 inset-x-[32%]' : 'inset-7'
                  }`}
                >
                  <span className="font-mono-nexo text-[10px] bg-[#0D0D0F]/90 text-[#F5D000] px-2.5 py-1 rounded-[4px] text-center">
                    ENCUADRÁ {FACE_META[activeFace].label.toUpperCase()}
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
                    Capturar {FACE_META[activeFace].label}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs sm:text-sm text-[#1C1C22] leading-relaxed">
                  Escaneá la <strong className="text-[#901D78]">Portada</strong> y sumá
                  opcionalmente el <strong>Lomo</strong> (para verlo real en tu estante 3D) y la{' '}
                  <strong>Contratapa</strong> (transcribe automáticamente la sinopsis y lee el ISBN).
                </p>

                {/* 3 Face Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {(['front', 'spine', 'back'] as BookFace[]).map((face) => {
                    const meta = FACE_META[face];
                    const imgUrl = getFaceUrl(face);
                    return (
                      <div
                        key={face}
                        className={`rounded-[12px] border-2 border-[#0D0D0F] p-3.5 flex flex-col justify-between gap-3 transition ${
                          imgUrl
                            ? 'bg-[#F7EAF4] shadow-[4px_4px_0_#901D78]'
                            : 'bg-white shadow-[4px_4px_0_#0D0D0F]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <span
                              className={`font-mono-nexo text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-[3px] ${
                                face === 'front'
                                  ? 'bg-[#901D78] text-white'
                                  : 'bg-[#EAE5D7] text-[#1C1C22]'
                              }`}
                            >
                              {meta.tag}
                            </span>
                            {imgUrl && (
                              <button
                                type="button"
                                onClick={() => clearFace(face)}
                                className="text-[10px] font-mono-nexo text-red-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" /> Quitar
                              </button>
                            )}
                          </div>
                          <h3 className="font-display font-bold text-base text-[#0D0D0F]">
                            {meta.label}
                          </h3>
                          <p className="text-[11px] text-[#5A5A66] mt-0.5">{meta.hint}</p>
                        </div>

                        {imgUrl ? (
                          <div className="h-36 rounded-[8px] border-2 border-[#0D0D0F] bg-[#0D0D0F] overflow-hidden flex items-center justify-center">
                            <img
                              src={imgUrl}
                              alt={meta.label}
                              className="h-full w-auto max-w-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="h-24 rounded-[8px] border-2 border-dashed border-[#0D0D0F]/25 bg-[#F4F1E8] flex items-center justify-center text-[#5A5A66]/60">
                            <BookOpen className="w-7 h-7" />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => startCameraForFace(face)}
                            className="nexo-btn bg-[#0D0D0F] text-white hover:bg-[#901D78] py-1.5 px-2 text-[11px] flex items-center justify-center gap-1"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#F5D000]" />
                            Cámara
                          </button>
                          <label className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#F5D000] py-1.5 px-2 text-[11px] flex items-center justify-center gap-1 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            Foto
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUploadForFace(face, e)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {cameraError && (
                  <p className="text-xs font-medium text-[#901D78] bg-[#F7EAF4] border-2 border-[#901D78] rounded-[8px] px-4 py-2.5">
                    {cameraError}
                  </p>
                )}

                {/* Engine status + Continue CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t-2 border-[#0D0D0F]/15">
                  <div className="flex items-center gap-2 text-xs text-[#5A5A66]">
                    <Sparkles className="w-4 h-4 text-[#901D78] shrink-0" />
                    <span>
                      {geminiApiKey
                        ? 'Motor activo: Gemini 2.5 Flash (multi-foto).'
                        : 'Motor activo: OCR en español gratuito (sin API key).'}
                    </span>
                    {!geminiApiKey && (
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          setSettingsOpen(true);
                        }}
                        className="font-display font-bold text-[#901D78] hover:underline cursor-pointer"
                      >
                        Usar Gemini
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!coverDataUrl}
                    onClick={handleAnalyzeAllFaces}
                    className={`nexo-btn px-5 py-2.5 text-sm flex items-center justify-center gap-2 ${
                      coverDataUrl
                        ? 'nexo-btn-yellow'
                        : 'bg-[#EAE5D7] text-[#5A5A66] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    Analizar libro y generar 3D
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 2: 4-CORNER PERSPECTIVE CROP */}
        {step === 'crop' && rawImageUrl && (
          <div className="p-4 sm:p-6 space-y-4">
            <p className="text-sm text-[#1C1C22]">
              Arrastrá las <strong className="text-[#901D78]">4 esquinas amarillas</strong> sobre
              los bordes de <strong>{FACE_META[activeFace].label}</strong> para enderezar la
              perspectiva.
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
                alt="Captura a recortar"
                className="max-h-[50dvh] w-auto block pointer-events-none"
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
                onClick={() => {
                  setRawImageUrl(null);
                  setStep('capture');
                }}
                className="nexo-btn bg-white text-[#0D0D0F] px-4 py-2 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmCrop}
                className="nexo-btn nexo-btn-yellow px-5 py-2.5 text-sm flex items-center gap-2"
              >
                <Crop className="w-4 h-4" />
                Guardar {FACE_META[activeFace].label}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW METADATA, SYNOPSIS & 3D FACES */}
        {step === 'details' && (
          <form onSubmit={handleSaveBook} className="p-4 sm:p-6 space-y-5">
            {isAnalyzing && (
              <div className="space-y-2 px-4 py-3 rounded-[10px] bg-[#F7EAF4] border-2 border-[#901D78] text-[#6D145B]">
                <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    {analysisNote}
                  </span>
                  <span className="font-mono-nexo text-xs font-bold">{analysisProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white border border-[#901D78]/40 overflow-hidden">
                  <div
                    className="h-full bg-[#901D78] transition-all duration-300"
                    style={{ width: `${analysisProgress}%` }}
                  />
                </div>
              </div>
            )}

            {!isAnalyzing && analysisNote && (
              <div className="text-xs text-[#1C1C22] bg-white border-2 border-[#0D0D0F] rounded-[8px] px-4 py-2.5">
                {analysisNote}
              </div>
            )}

            {/* Quick Nexo + Google Books search */}
            <div className="space-y-2">
              <label className="font-mono-nexo text-[11px] font-bold text-[#901D78] uppercase tracking-[0.09em]">
                Refinar buscando en Catálogo Nexo y Google Books
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCatalogSearch();
                    }
                  }}
                  placeholder="Título, autor o ISBN..."
                  className="flex-1 rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3.5 py-2 text-sm text-[#1C1C22] placeholder:text-[#5A5A66]/70 focus:outline-none focus:border-[#901D78]"
                />
                <button
                  type="button"
                  onClick={() => handleCatalogSearch()}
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

            <div className="grid grid-cols-1 sm:grid-cols-[175px_1fr] gap-5">
              {/* Scanned 3-Face Preview */}
              <div className="space-y-3">
                <div className="flex items-stretch justify-center gap-1.5 h-44">
                  {spineDataUrl && (
                    <div
                      className="w-8 rounded-[5px] overflow-hidden border-2 border-[#0D0D0F] bg-[#0D0D0F] shrink-0"
                      title="Lomo real escaneado"
                    >
                      <img src={spineDataUrl} alt="Lomo" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div
                    className="flex-1 rounded-[7px] overflow-hidden border-2 border-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F] bg-[#0D0D0F]"
                    title="Portada escaneada"
                  >
                    {coverDataUrl && (
                      <img
                        src={coverDataUrl}
                        alt="Portada"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>

                {backCoverDataUrl && (
                  <div className="flex items-center gap-2 bg-[#F7EAF4] border border-[#901D78]/40 rounded-[6px] px-2.5 py-1.5 text-[11px] text-[#6D145B]">
                    <img
                      src={backCoverDataUrl}
                      alt="Contratapa"
                      className="w-6 h-8 rounded border border-[#0D0D0F] object-cover"
                    />
                    <span className="font-medium leading-tight">Contratapa 3D lista</span>
                  </div>
                )}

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
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Metadata Form */}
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

                <div className="grid grid-cols-3 gap-2.5">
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
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-2.5 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    />
                  </div>
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Estante
                    </label>
                    <select
                      value={shelfIndex}
                      onChange={(e) => setShelfIndex(Number(e.target.value))}
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-2 py-2 text-xs sm:text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    >
                      <option value={0}>Estante 1</option>
                      <option value={1}>Estante 2</option>
                      <option value={2}>Estante 3</option>
                      <option value={3}>Estante 4</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Posición
                    </label>
                    <select
                      value={displayMode}
                      onChange={(e) => setDisplayMode(e.target.value as BookDisplayMode)}
                      className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-2 py-2 text-xs sm:text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                    >
                      <option value="spine">De lomo</option>
                      <option value="front">Exhibición</option>
                      <option value="stacked">Apilado</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                    Sinopsis {backCoverDataUrl ? '(transcrita de la contratapa)' : ''}
                  </label>
                  <textarea
                    rows={4}
                    value={synopsis}
                    onChange={(e) => setSynopsis(e.target.value)}
                    placeholder="La sinopsis aparecerá acá automáticamente o podés editarla..."
                    className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78] resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t-2 border-[#0D0D0F]/15">
              <button
                type="button"
                onClick={() => setStep('capture')}
                className="nexo-btn bg-white text-[#0D0D0F] px-4 py-2 text-xs"
              >
                ← Volver a fotos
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
