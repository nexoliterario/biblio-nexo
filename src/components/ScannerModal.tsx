import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Barcode,
  BookOpen,
  Camera,
  Check,
  Crop,
  Loader2,
  Move,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { encodeShelfIndex, type BookDisplayMode } from '../types/book';
import { computeBookcaseUnlocks } from '../utils/achievements';
import {
  buildFrameCorners,
  rotateDataUrl90,
  warpBookCover,
  type Point2D,
} from '../utils/perspectiveWarp';
import {
  analyzeBookFacesWithEdgeFunction,
  analyzeBookFacesWithGemini,
  lookupBookByIsbn,
  searchBooksWithNexoPriority,
  transcribeSynopsisFromPhoto,
  type RecognizedBookMetadata,
} from '../services/bookRecognition';
import { findDuplicateBook } from '../services/socialService';
import { IsbnBarcodeReader } from './IsbnBarcodeReader';

type Step = 'capture' | 'crop' | 'details';
type BookFace = 'front' | 'spine' | 'back';
type CropMode = 'frame' | 'corners';

const COVER_CORNERS: [Point2D, Point2D, Point2D, Point2D] = [
  { x: 0.14, y: 0.08 },
  { x: 0.86, y: 0.08 },
  { x: 0.86, y: 0.92 },
  { x: 0.14, y: 0.92 },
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
    tag: 'ESTILO SLOWREAD',
    hint: 'Alineá el lomo en la guía vertical',
    width: 180,
    height: 768,
  },
  back: {
    label: 'Contratapa',
    tag: 'OPCIONAL · 3D',
    hint: 'Textura trasera liviana para el modelo 3D',
    width: 512,
    height: 768,
  },
};

export function ScannerModal() {
  const isOpen = useLibraryStore((s) => s.isScannerOpen);
  const spineEditBookId = useLibraryStore((s) => s.spineEditBookId);
  const activeBookcaseIndex = useLibraryStore((s) => s.activeBookcaseIndex);
  const profile = useLibraryStore((s) => s.profile);
  const books = useLibraryStore((s) => s.books);
  const setOpen = useLibraryStore((s) => s.setScannerOpen);
  const addBook = useLibraryStore((s) => s.addBook);
  const updateBook = useLibraryStore((s) => s.updateBook);
  const selectBook = useLibraryStore((s) => s.selectBook);
  const nexoCatalog = useLibraryStore((s) => s.nexoCatalog);
  const geminiApiKey = useLibraryStore((s) => s.geminiApiKey);
  const setSettingsOpen = useLibraryStore((s) => s.setSettingsOpen);

  const editingBook = useMemo(
    () => (spineEditBookId ? books.find((b) => b.id === spineEditBookId) || null : null),
    [spineEditBookId, books]
  );

  const [step, setStep] = useState<Step>('capture');
  const [activeFace, setActiveFace] = useState<BookFace>('front');
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [imgAspect, setImgAspect] = useState(0.75);

  // SlowRead-style viewfinder & simple 1-thumb frame crop state
  const [spineSlotWidth, setSpineSlotWidth] = useState(0.18); // 4%..44% of camera width
  const [cropMode, setCropMode] = useState<CropMode>('frame');
  const [frameCenterX, setFrameCenterX] = useState(0.5);
  const [frameCenterY, setFrameCenterY] = useState(0.5);
  const [frameWidth, setFrameWidth] = useState(0.18);
  const [frameHeight, setFrameHeight] = useState(0.86);
  const [frameAngle, setFrameAngle] = useState(0);
  const [draggingFrame, setDraggingFrame] = useState<{
    startX: number;
    startY: number;
    origCX: number;
    origCY: number;
  } | null>(null);

  // 4-corner perspective state + Magnifier Loupe
  const [manualCorners, setManualCorners] =
    useState<[Point2D, Point2D, Point2D, Point2D]>(COVER_CORNERS);
  const [draggingCorner, setDraggingCorner] = useState<number | null>(null);

  // Rectified 3-face textures
  const [coverDataUrl, setCoverDataUrl] = useState('');
  const [spineDataUrl, setSpineDataUrl] = useState('');
  const [backCoverDataUrl, setBackCoverDataUrl] = useState('');

  // Live camera & ISBN barcode reader
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isbnScannerActive, setIsbnScannerActive] = useState(false);
  const [isbnStatusMsg, setIsbnStatusMsg] = useState('');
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
  const [pageCountInput, setPageCountInput] = useState('240');
  const [userEditedPages, setUserEditedPages] = useState(false);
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
  const [isTranscribingSynopsis, setIsTranscribingSynopsis] = useState(false);
  const [synopsisScanStatus, setSynopsisScanStatus] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraReady(false);
  };

  // Reliably bind MediaStream to <video> AFTER React commits it to the DOM (fixes black screen!)
  useEffect(() => {
    if (!cameraActive || !streamRef.current) return;
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = streamRef.current;
    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {});
    }
  }, [cameraActive]);

  // Auto-open Spine viewfinder when launched from BookInspectorPanel ("Escanear lomo físico real")
  useEffect(() => {
    if (isOpen && spineEditBookId) {
      setActiveFace('spine');
      setStep('capture');
    }
  }, [isOpen, spineEditBookId]);

  useEffect(() => {
    if (!isOpen) stopCamera();
    return () => stopCamera();
  }, [isOpen]);

  const activeCorners = useMemo<[Point2D, Point2D, Point2D, Point2D]>(() => {
    if (cropMode === 'corners') return manualCorners;
    return buildFrameCorners({
      centerX: frameCenterX,
      centerY: frameCenterY,
      width: frameWidth,
      height: frameHeight,
      angleDeg: frameAngle,
      aspectRatio: imgAspect,
    });
  }, [
    cropMode,
    manualCorners,
    frameCenterX,
    frameCenterY,
    frameWidth,
    frameHeight,
    frameAngle,
    imgAspect,
  ]);

  const resetForm = () => {
    stopCamera();
    setStep('capture');
    setActiveFace('front');
    setRawImageUrl(null);
    setManualCorners(COVER_CORNERS);
    setCoverDataUrl('');
    setSpineDataUrl('');
    setBackCoverDataUrl('');
    setTitle('');
    setAuthor('');
    setPublisher('');
    setSynopsis('');
    setPageCountInput('240');
    setUserEditedPages(false);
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
    setIsbnScannerActive(false);
    setIsbnStatusMsg('');
    setNexoId(undefined);
    setIsNexoEdition(false);
    setStoreUrl(undefined);
  };

  const handleClose = () => {
    resetForm();
    setOpen(false);
  };

  const prepareCropForImage = (face: BookFace, dataUrl: string, customSlotW?: number) => {
    setActiveFace(face);
    setRawImageUrl(dataUrl);
    setFrameCenterX(0.5);
    setFrameCenterY(0.5);
    setFrameAngle(0);

    if (face === 'spine') {
      const w = customSlotW ?? spineSlotWidth;
      setCropMode('frame');
      setFrameWidth(w);
      setFrameHeight(0.88);
      setManualCorners([
        { x: 0.5 - w / 2, y: 0.06 },
        { x: 0.5 + w / 2, y: 0.06 },
        { x: 0.5 + w / 2, y: 0.94 },
        { x: 0.5 - w / 2, y: 0.94 },
      ]);
    } else {
      setCropMode('frame');
      setFrameWidth(0.72);
      setFrameHeight(0.84);
      setManualCorners(COVER_CORNERS);
    }
    setStep('crop');
  };

  const startCameraForFace = async (face: BookFace) => {
    stopCamera();
    setActiveFace(face);
    setCameraError('');
    setCameraReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 1920 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError(
        'No pudimos acceder a la cámara en vivo. Usá "Foto" para abrir la cámara nativa o galería.'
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
    prepareCropForImage(activeFace, dataUrl, activeFace === 'spine' ? spineSlotWidth : undefined);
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
        prepareCropForImage(face, result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRotateRaw90 = async () => {
    if (!rawImageUrl) return;
    const rotated = await rotateDataUrl90(rawImageUrl, true);
    setRawImageUrl(rotated);
  };

  const handleSwitchCropMode = (nextMode: CropMode) => {
    if (nextMode === 'corners' && cropMode === 'frame') {
      // Seed the 4 corners from the current simple frame so there's zero jump!
      setManualCorners(activeCorners);
    }
    setCropMode(nextMode);
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropContainerRef.current) return;
    const rect = cropContainerRef.current.getBoundingClientRect();

    if (draggingCorner !== null && cropMode === 'corners') {
      const x = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
      setManualCorners((prev) => {
        const next = [...prev] as [Point2D, Point2D, Point2D, Point2D];
        next[draggingCorner] = { x, y };
        return next;
      });
    } else if (draggingFrame && cropMode === 'frame') {
      const dx = (e.clientX - draggingFrame.startX) / rect.width;
      const dy = (e.clientY - draggingFrame.startY) / rect.height;
      setFrameCenterX(Math.max(0.08, Math.min(0.92, draggingFrame.origCX + dx)));
      setFrameCenterY(Math.max(0.08, Math.min(0.92, draggingFrame.origCY + dy)));
    }
  };

  const handleConfirmCrop = () => {
    if (!rawImgRef.current) return;
    const spec = FACE_META[activeFace];
    const { dataUrl, palette } = warpBookCover(
      rawImgRef.current,
      activeCorners,
      spec.width,
      spec.height
    );

    // Quick-edit mode: updating real spine of an already-saved book!
    if (editingBook && activeFace === 'spine') {
      updateBook(editingBook.id, {
        spineDataUrl: dataUrl,
        displayMode: 'spine',
      });
      handleClose();
      return;
    }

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

  const handleIsbnDetected = async (detectedIsbn: string) => {
    setIsbnScannerActive(false);
    setIsbn(detectedIsbn);
    setIsbnStatusMsg(`Código ISBN ${detectedIsbn} detectado · Buscando libro...`);
    setIsSearching(true);
    try {
      const found = await lookupBookByIsbn(detectedIsbn, nexoCatalog);
      if (found) {
        setTitle(found.title);
        setAuthor(found.author);
        if (found.publisher) setPublisher(found.publisher);
        if (found.synopsis) setSynopsis(found.synopsis);
        if (found.pageCount && !userEditedPages) setPageCountInput(String(found.pageCount));
        if (found.isNexoEdition) {
          setIsNexoEdition(true);
          setNexoId(found.nexoId);
          setStoreUrl(found.storeUrl);
        }
        setIsbnStatusMsg(`✓ ISBN ${detectedIsbn}: "${found.title}" (${found.pageCount} págs.)`);
        if (coverDataUrl) {
          setStep('details');
        }
      } else {
        setIsbnStatusMsg(
          `ISBN ${detectedIsbn} leído, pero no figura en Google Books. Escaneá portada y contratapa para leerlo con Gemini IA.`
        );
      }
    } catch {
      setIsbnStatusMsg(`ISBN ${detectedIsbn} leído. Podés completar los datos escaneando la tapa.`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAnalyzeAllFaces = async () => {
    if (!coverDataUrl) return;
    setStep('details');
    setIsAnalyzing(true);
    setAnalysisProgress(25);

    try {
      let meta: RecognizedBookMetadata;

      if (geminiApiKey.trim()) {
        setAnalysisNote('Analizando portada, lomo y contratapa con Gemini 2.5 Flash...');
        setAnalysisProgress(55);
        meta = await analyzeBookFacesWithGemini({
          frontDataUrl: coverDataUrl,
          spineDataUrl: spineDataUrl || undefined,
          backDataUrl: backCoverDataUrl || undefined,
          apiKey: geminiApiKey,
          catalog: nexoCatalog,
        });
      } else {
        setAnalysisNote('Analizando fotos con Gemini 2.5 Flash (IA de BiblioNexo)...');
        setAnalysisProgress(55);
        meta = await analyzeBookFacesWithEdgeFunction({
          frontDataUrl: coverDataUrl,
          spineDataUrl: spineDataUrl || undefined,
          backDataUrl: backCoverDataUrl || undefined,
          catalog: nexoCatalog,
        });
      }
      setAnalysisProgress(100);

      // Don't overwrite verified ISBN title/author if already scanned by barcode
      if (meta.title && !title.trim()) setTitle(meta.title);
      else if (meta.title && !isbn) setTitle(meta.title);
      if (meta.author && (!author.trim() || !isbn)) setAuthor(meta.author);
      if (meta.publisher) setPublisher(meta.publisher);
      if (meta.synopsis && (backCoverDataUrl || !synopsis.trim())) setSynopsis(meta.synopsis);
      if (meta.pageCount && !isbn && !userEditedPages) setPageCountInput(String(meta.pageCount));
      if (meta.isbn && !isbn) setIsbn(meta.isbn);
      if (meta.spineColor) setSpineColor(meta.spineColor);
      if (meta.accentColor) setAccentColor(meta.accentColor);
      if (meta.textColor) setTextColor(meta.textColor);

      if (meta.isNexoEdition) {
        setIsNexoEdition(true);
        setNexoId(meta.nexoId);
        setStoreUrl(meta.storeUrl);
        setAnalysisNote('¡Libro reconocido del Catálogo Oficial de Nexo Editorial!');
      } else if (backCoverDataUrl && meta.synopsis) {
        setAnalysisNote('¡Sinopsis transcrita con Gemini IA y datos listos para revisar!');
      } else if (meta.title) {
        setAnalysisNote('¡Libro reconocido con Gemini 2.5 Flash!');
      } else {
        setAnalysisNote(
          'Texturas 3D listas. Buscá el título o escaneá el código de barras ISBN abajo.'
        );
      }
    } catch (err) {
      setAnalysisNote(
        err instanceof Error
          ? `${err.message} — Podés usar el escáner de código de barras ISBN o buscar el título abajo.`
          : 'No se pudo analizar automáticamente. Probá con el código de barras ISBN o el buscador.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleTranscribeSynopsisPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsTranscribingSynopsis(true);
    setSynopsisScanStatus('Leyendo y transcribiendo sinopsis con Gemini IA...');
    setAnalysisNote('Transcribiendo sinopsis en alta definición con Gemini...');
    try {
      const text = await transcribeSynopsisFromPhoto(file, geminiApiKey);
      if (text) {
        setSynopsis(text);
        setSynopsisScanStatus('✓ ¡Sinopsis transcrita limpiamente!');
        setAnalysisNote('¡Sinopsis transcrita limpiamente!');
      } else {
        setSynopsisScanStatus('No se detectó texto claro. Probá acercando un poco más la cámara.');
        setAnalysisNote('No pudimos leer texto claro en esa foto. Probá acercando un poco más.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo transcribir la sinopsis.';
      setSynopsisScanStatus(`Error: ${msg}`);
      setAnalysisNote(msg);
    } finally {
      setIsTranscribingSynopsis(false);
      e.target.value = '';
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
    if (item.pageCount && !userEditedPages) setPageCountInput(String(item.pageCount));
    if (item.isbn) setIsbn(item.isbn);
    setIsNexoEdition(Boolean(item.isNexoEdition));
    setNexoId(item.nexoId);
    setStoreUrl(item.storeUrl);
    setSearchResults([]);
  };

  const duplicateBook = useMemo(() => {
    if (editingBook || !title.trim()) return undefined;
    return findDuplicateBook(books, { nexoId, isbn, title, author });
  }, [editingBook, books, nexoId, isbn, title, author]);

  const parsedPageCount = Math.max(
    30,
    Math.min(1200, parseInt(pageCountInput.replace(/[^0-9]/g, ''), 10) || 240)
  );

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    // Prevent duplicates: update existing book with new scanned textures/metadata instead
    if (duplicateBook) {
      updateBook(duplicateBook.id, {
        title: title.trim(),
        author: author.trim() || duplicateBook.author,
        publisher: publisher.trim() || duplicateBook.publisher,
        synopsis: synopsis.trim() || duplicateBook.synopsis,
        pageCount: parsedPageCount,
        isbn: isbn.trim() || duplicateBook.isbn,
        coverDataUrl: coverDataUrl || duplicateBook.coverDataUrl,
        spineDataUrl: spineDataUrl || duplicateBook.spineDataUrl,
        backCoverDataUrl: backCoverDataUrl || duplicateBook.backCoverDataUrl,
        spineColor,
        accentColor,
        textColor,
        sprayedEdgeColor: sprayedEdgeColor || duplicateBook.sprayedEdgeColor,
      });
      selectBook(duplicateBook.id);
      handleClose();
      return;
    }

    const unlocks = computeBookcaseUnlocks(books, profile?.username);
    const targetBookcase = unlocks[activeBookcaseIndex]?.unlocked ? activeBookcaseIndex : 0;

    addBook({
      title: title.trim(),
      author: author.trim() || 'Autor desconocido',
      publisher: publisher.trim(),
      synopsis: synopsis.trim() || 'Sinopsis pendiente.',
      pageCount: parsedPageCount,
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
      shelfIndex: encodeShelfIndex(targetBookcase, shelfIndex),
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

  // Viewfinder mask side percentages for SlowRead-style spine cutout
  const maskSidePct = activeFace === 'spine' ? ((1 - spineSlotWidth) / 2) * 100 : 12;
  const maskTopPct = activeFace === 'spine' ? 6 : 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/80 backdrop-blur-sm p-2.5 sm:p-5">
      <div className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto nexo-card-cream text-[#1C1C22]">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#901D78] nexo-chevron-bg text-white border-b-2 border-[#0D0D0F]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
              {editingBook
                ? `LOMO REAL · ${editingBook.title.toUpperCase()}`
                : step === 'capture'
                ? 'PASO 1 DE 3 · ESCANEAR PORTADA, LOMO Y CONTRATAPA'
                : step === 'crop'
                ? `PASO 2 DE 3 · ENCUADRAR ${FACE_META[activeFace].label.toUpperCase()}`
                : 'PASO 3 DE 3 · DATOS, SINOPSIS Y MODELO 3D'}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight leading-none">
              {editingBook ? 'Escanear lomo físico' : 'Escáner 3D de libro físico'}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: CAPTURE HUB OR LIVE SLOWREAD VIEWFINDER OR ISBN BARCODE */}
        {step === 'capture' && (
          <div className="p-4 sm:p-6 space-y-5">
            {isbnScannerActive ? (
              <IsbnBarcodeReader
                onDetected={handleIsbnDetected}
                onCancel={() => setIsbnScannerActive(false)}
              />
            ) : cameraActive ? (
              <div className="space-y-3">
                <div className="relative rounded-[12px] overflow-hidden bg-[#0D0D0F] aspect-[3/4] max-h-[56dvh] mx-auto border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F]">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onPlaying={() => setCameraReady(true)}
                    onLoadedMetadata={() => setCameraReady(true)}
                    className="w-full h-full object-cover"
                  />
                  {!cameraReady && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D0D0F] text-white/80 text-xs z-10">
                      <Loader2 className="w-6 h-6 animate-spin text-[#F5D000]" />
                      Iniciando cámara...
                    </div>
                  )}

                  {/* SlowRead-style darkened cutout viewfinder mask */}
                  <div
                    className="absolute inset-x-0 top-0 bg-black/60 pointer-events-none"
                    style={{ height: `${maskTopPct}%` }}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/60 pointer-events-none"
                    style={{ height: `${maskTopPct}%` }}
                  />
                  <div
                    className="absolute left-0 bg-black/60 pointer-events-none"
                    style={{
                      top: `${maskTopPct}%`,
                      bottom: `${maskTopPct}%`,
                      width: `${maskSidePct}%`,
                    }}
                  />
                  <div
                    className="absolute right-0 bg-black/60 pointer-events-none"
                    style={{
                      top: `${maskTopPct}%`,
                      bottom: `${maskTopPct}%`,
                      width: `${maskSidePct}%`,
                    }}
                  />

                  {/* Crisp glowing yellow cutout frame */}
                  <div
                    className="absolute border-2 border-[#F5D000] rounded-[6px] pointer-events-none shadow-[0_0_0_1px_rgba(0,0,0,0.6)] flex items-end justify-center pb-2"
                    style={{
                      top: `${maskTopPct}%`,
                      bottom: `${maskTopPct}%`,
                      left: `${maskSidePct}%`,
                      right: `${maskSidePct}%`,
                    }}
                  >
                    <span className="font-mono-nexo text-[9px] bg-[#0D0D0F]/90 text-[#F5D000] px-2 py-0.5 rounded-[3px] whitespace-nowrap">
                      ALINEÁ {FACE_META[activeFace].label.toUpperCase()} AQUÍ
                    </span>
                  </div>
                </div>

                {/* Live Spine Width Slider (just like SlowRead!) */}
                {activeFace === 'spine' && (
                  <div className="max-w-xs mx-auto bg-white rounded-[10px] border-2 border-[#0D0D0F] px-3.5 py-2 space-y-1">
                    <div className="flex items-center justify-between font-mono-nexo text-[10px] text-[#5A5A66]">
                      <span>LOMO FINO</span>
                      <span className="text-[#901D78] font-bold">ANCHO DEL MARCO</span>
                      <span>GRUESO</span>
                    </div>
                    <input
                      type="range"
                      min={0.04}
                      max={0.44}
                      step={0.01}
                      value={spineSlotWidth}
                      onChange={(e) => setSpineSlotWidth(Number(e.target.value))}
                      className="w-full accent-[#901D78] cursor-pointer"
                    />
                  </div>
                )}

                <div className="flex justify-center gap-3">
                  <button
                    onClick={stopCamera}
                    className="nexo-btn bg-white text-[#0D0D0F] px-4 py-2 text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={captureFromVideo}
                    className="nexo-btn nexo-btn-yellow px-6 py-2.5 text-sm flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capturar {FACE_META[activeFace].label}
                  </button>
                </div>
              </div>
            ) : editingBook ? (
              /* Quick 1-step Spine Scanner for an existing book */
              <div className="space-y-4">
                <p className="text-sm text-[#1C1C22]">
                  Sacale una foto vertical al lomo físico de{' '}
                  <strong className="text-[#901D78]">{editingBook.title}</strong> alineándolo dentro
                  de la guía. Se aplicará al instante en tu estantería 3D.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => startCameraForFace('spine')}
                    className="nexo-card-dark p-6 text-left flex flex-col gap-2 cursor-pointer hover:-translate-y-0.5 transition"
                  >
                    <Camera className="w-7 h-7 text-[#F5D000]" />
                    <span className="font-display text-lg font-bold text-white">
                      Cámara con guía vertical
                    </span>
                    <span className="text-xs text-white/75">
                      Ajustá el grosor del marco y capturá en 1 toque.
                    </span>
                  </button>
                  <label className="nexo-card p-6 text-left flex flex-col gap-2 cursor-pointer hover:-translate-y-0.5 transition">
                    <Upload className="w-7 h-7 text-[#901D78]" />
                    <span className="font-display text-lg font-bold text-[#0D0D0F]">
                      Subir foto del lomo
                    </span>
                    <span className="text-xs text-[#5A5A66]">
                      Desde tu galería o cámara nativa (podés rotarla 90°).
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUploadForFace('spine', e)}
                      className="hidden"
                    />
                  </label>
                </div>
                {cameraError && (
                  <p className="text-xs font-medium text-[#901D78] bg-[#F7EAF4] border-2 border-[#901D78] rounded-[8px] px-4 py-2.5">
                    {cameraError}
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border-2 border-[#0D0D0F] rounded-[10px] p-3">
                  <div className="text-xs text-[#1C1C22]">
                    <p className="font-display font-bold text-sm text-[#0D0D0F]">
                      ¿Tiene código de barras ISBN atrás?
                    </p>
                    <p className="text-[#5A5A66]">
                      Escanealo en 1 segundo para traer título, autor, páginas y sinopsis exactos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsbnScannerActive(true)}
                    className="nexo-btn nexo-btn-dark px-3.5 py-2 text-xs flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Barcode className="w-4 h-4 text-[#F5D000]" />
                    Escanear ISBN
                  </button>
                </div>

                {isbnStatusMsg && (
                  <div className="text-xs font-medium text-[#0D0D0F] bg-[#F5D000]/25 border-2 border-[#0D0D0F] rounded-[8px] px-3.5 py-2">
                    {isbnStatusMsg}
                  </div>
                )}

                <p className="text-xs sm:text-sm text-[#1C1C22] leading-relaxed">
                  Escaneá la <strong className="text-[#901D78]">Portada</strong> y sumá
                  opcionalmente el <strong>Lomo real</strong> (con guía vertical ajustable tipo
                  SlowRead) y la <strong>Contratapa</strong> (Gemini IA transcribe la sinopsis).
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
                                  : face === 'spine'
                                  ? 'bg-[#F5D000] text-[#0D0D0F]'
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

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t-2 border-[#0D0D0F]/15">
                  <div className="flex items-center gap-2 text-xs text-[#5A5A66]">
                    <Sparkles className="w-4 h-4 text-[#901D78] shrink-0" />
                    <span>Motor activo: Gemini 2.5 Flash IA + Escáner de código de barras ISBN.</span>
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

        {/* STEP 2: SLOWREAD-STYLE 1-THUMB FRAME CROPPER + OPTIONAL 4-CORNER WITH LOUPE */}
        {step === 'crop' && rawImageUrl && (
          <div className="p-4 sm:p-5 space-y-4">
            {/* Mode Switcher + Rotate 90° */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSwitchCropMode('frame')}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] flex items-center gap-1.5 cursor-pointer ${
                    cropMode === 'frame'
                      ? 'bg-[#0D0D0F] text-[#F5D000]'
                      : 'bg-white text-[#1C1C22]'
                  }`}
                >
                  <Move className="w-3.5 h-3.5" />
                  Marco fácil (1 dedo)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchCropMode('corners')}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] flex items-center gap-1.5 cursor-pointer ${
                    cropMode === 'corners'
                      ? 'bg-[#0D0D0F] text-[#F5D000]'
                      : 'bg-white text-[#1C1C22]'
                  }`}
                >
                  <Crop className="w-3.5 h-3.5" />
                  4 esquinas
                </button>
              </div>

              <button
                type="button"
                onClick={handleRotateRaw90}
                className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#F5D000] px-3 py-1.5 text-xs flex items-center gap-1.5"
                title="Rotar foto 90° si la sacaste horizontal"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Rotar 90°
              </button>
            </div>

            {/* Interactive Image Canvas */}
            <div
              ref={cropContainerRef}
              onPointerMove={handleCropPointerMove}
              onPointerUp={() => {
                setDraggingCorner(null);
                setDraggingFrame(null);
              }}
              onPointerLeave={() => {
                setDraggingCorner(null);
                setDraggingFrame(null);
              }}
              onPointerDown={(e) => {
                if (cropMode !== 'frame') return;
                setDraggingFrame({
                  startX: e.clientX,
                  startY: e.clientY,
                  origCX: frameCenterX,
                  origCY: frameCenterY,
                });
              }}
              className={`relative mx-auto w-fit max-w-full select-none touch-none rounded-[10px] overflow-hidden border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F] bg-[#0D0D0F] ${
                cropMode === 'frame' ? 'cursor-move' : ''
              }`}
            >
              <img
                ref={rawImgRef}
                src={rawImageUrl}
                alt="Captura a recortar"
                onLoad={(e) => {
                  const im = e.currentTarget;
                  if (im.naturalWidth && im.naturalHeight) {
                    setImgAspect(im.naturalWidth / im.naturalHeight);
                  }
                }}
                className="max-h-[46dvh] w-auto block pointer-events-none"
              />

              {/* Darkened surround + golden crop quadrilateral */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <defs>
                  <mask id="crop-cutout">
                    <rect width="100" height="100" fill="white" />
                    <polygon
                      points={activeCorners.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                      fill="black"
                    />
                  </mask>
                </defs>
                <rect width="100" height="100" fill="rgba(13,13,15,0.58)" mask="url(#crop-cutout)" />
                <polygon
                  points={activeCorners.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                  fill="none"
                  stroke="#F5D000"
                  strokeWidth="0.9"
                />
              </svg>

              {/* Floating Magnifier Loupe when dragging a corner so thumb never hides the edge! */}
              {cropMode === 'corners' && draggingCorner !== null && (
                <div className="absolute top-2 left-2 w-24 h-24 rounded-full border-3 border-[#F5D000] shadow-xl overflow-hidden bg-black pointer-events-none z-20">
                  <div
                    className="w-full h-full"
                    style={{
                      backgroundImage: `url(${rawImageUrl})`,
                      backgroundSize: '260% 260%',
                      backgroundPosition: `${manualCorners[draggingCorner].x * 100}% ${
                        manualCorners[draggingCorner].y * 100
                      }%`,
                    }}
                  />
                  {/* Crosshair */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-full h-[1px] bg-[#F5D000]/80" />
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-full w-[1px] bg-[#F5D000]/80" />
                  </div>
                </div>
              )}

              {/* 4 Corner handles (only in 4-corner mode) */}
              {cropMode === 'corners' &&
                manualCorners.map((pt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.target as HTMLElement).setPointerCapture(e.pointerId);
                      setDraggingCorner(idx);
                    }}
                    style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center cursor-grab active:cursor-grabbing"
                    aria-label={`Esquina ${idx + 1}`}
                  >
                    <span className="w-6 h-6 rounded-full bg-[#F5D000] border-2 border-[#0D0D0F] shadow-md flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D0D0F]" />
                    </span>
                  </button>
                ))}
            </div>

            {/* Easy 1-Thumb Sliders in Frame Mode */}
            {cropMode === 'frame' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white rounded-[10px] border-2 border-[#0D0D0F] p-3">
                <div className="space-y-0.5">
                  <div className="flex justify-between font-mono-nexo text-[10px] text-[#5A5A66]">
                    <span>ANCHO</span>
                    <span className="text-[#901D78] font-bold">{Math.round(frameWidth * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.04}
                    max={0.95}
                    step={0.01}
                    value={frameWidth}
                    onChange={(e) => setFrameWidth(Number(e.target.value))}
                    className="w-full accent-[#901D78] cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between font-mono-nexo text-[10px] text-[#5A5A66]">
                    <span>ALTO</span>
                    <span className="text-[#901D78] font-bold">{Math.round(frameHeight * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.98}
                    step={0.01}
                    value={frameHeight}
                    onChange={(e) => setFrameHeight(Number(e.target.value))}
                    className="w-full accent-[#901D78] cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between font-mono-nexo text-[10px] text-[#5A5A66]">
                    <span>ENDEREZAR</span>
                    <span className="text-[#901D78] font-bold">
                      {frameAngle > 0 ? `+${frameAngle}°` : `${frameAngle}°`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={0.5}
                    value={frameAngle}
                    onChange={(e) => setFrameAngle(Number(e.target.value))}
                    className="w-full accent-[#901D78] cursor-pointer"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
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
                <Check className="w-4 h-4" />
                {editingBook ? 'Aplicar lomo al libro 3D' : `Guardar ${FACE_META[activeFace].label}`}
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

            {duplicateBook && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#F5D000]/25 border-2 border-[#0D0D0F] rounded-[10px] px-4 py-3 text-xs">
                <div>
                  <p className="font-display font-bold text-[#0D0D0F]">
                    Ya tenés “{duplicateBook.title}” en tu biblioteca (Estante{' '}
                    {duplicateBook.shelfIndex + 1}).
                  </p>
                  <p className="text-[#5A5A66] mt-0.5">
                    Al guardar se actualizarán las fotos y datos de ese ejemplar sin duplicarlo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectBook(duplicateBook.id);
                    handleClose();
                  }}
                  className="nexo-btn bg-white text-[#0D0D0F] px-3 py-1.5 text-[11px] shrink-0"
                >
                  Ver en mi estante
                </button>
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

                <div>
                  <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                    Editorial
                  </label>
                  <input
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    placeholder="Ej: Nexo Editorial, Anagrama, Alfaguara..."
                    className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-sm text-[#1C1C22] focus:outline-none focus:border-[#901D78]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block mb-1">
                      Páginas
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={pageCountInput}
                      onChange={(e) => {
                        setUserEditedPages(true);
                        setPageCountInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                      }}
                      placeholder="160"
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

                <div className="space-y-2">
                  <label className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] block">
                    Sinopsis
                  </label>

                  {/* Big, prominent button to scan synopsis text directly */}
                  <label className="nexo-btn nexo-btn-yellow w-full py-2.5 px-3.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
                    {isTranscribingSynopsis ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Camera className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {isTranscribingSynopsis
                        ? 'Transcribiendo texto con Gemini...'
                        : 'Escanear solo texto de la sinopsis'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleTranscribeSynopsisPhoto}
                      className="hidden"
                    />
                  </label>

                  {synopsisScanStatus && (
                    <p
                      className={`text-[11px] font-medium px-2.5 py-1.5 rounded-[6px] border ${
                        synopsisScanStatus.startsWith('Error:')
                          ? 'bg-red-50 border-red-400 text-red-700'
                          : synopsisScanStatus.startsWith('✓')
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : 'bg-[#F7EAF4] border-[#901D78]/40 text-[#6D145B]'
                      }`}
                    >
                      {synopsisScanStatus}
                    </p>
                  )}

                  <textarea
                    rows={4}
                    value={synopsis}
                    onChange={(e) => setSynopsis(e.target.value)}
                    placeholder="La sinopsis aparecerá acá automáticamente o tocá el botón amarillo para sacarle foto al texto..."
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
                {duplicateBook ? 'Actualizar mi libro existente' : 'Agregar modelo 3D a BiblioNexo'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
