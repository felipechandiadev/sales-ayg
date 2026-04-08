'use client';

import React, { useRef, useState } from 'react';
import { Upload, Camera, X, FileText, Image as ImageIcon, Loader } from 'lucide-react';
import { VentaWizardState } from '@/app/(main)/nueva-venta/page';
import { CameraModal } from './CameraModal';

interface Step2Props {
  venta: VentaWizardState;
  onMediaFilesSelected?: (files: File[]) => void;
  onNext: () => void;
  onPrev: () => void;
}

interface MediaPreview {
  id: string;
  file: File;
  preview: string;
  type: 'image' | 'pdf' | 'other';
}

export function Step2AttachMedia({
  venta,
  onMediaFilesSelected,
  onNext,
  onPrev,
}: Step2Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mediaItems, setMediaItems] = useState<MediaPreview[]>([]);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const getMediaType = (file: File): 'image' | 'pdf' | 'other' => {
    if (file.type.startsWith('image/')) return 'image';
    if (file.type === 'application/pdf') return 'pdf';
    return 'other';
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;

    Array.from(files).forEach(file => {
      const type = getMediaType(file);

      // Only allow images and PDFs
      if (type === 'other') {
        alert('Solo se permiten imágenes y archivos PDF');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const preview = e.target?.result as string;
        const newMedia: MediaPreview = {
          id: `temp_${Date.now()}_${Math.random()}`,
          file,
          preview,
          type,
        };
        setMediaItems(prev => [...prev, newMedia]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const startCamera = async () => {
    setIsCameraModalOpen(true);
  };

  const handleCapturedPhoto = (file: File) => {
    const preview = URL.createObjectURL(file);
    const newMedia: MediaPreview = {
      id: `temp_${Date.now()}_${Math.random()}`,
      file,
      preview,
      type: 'image',
    };
    setMediaItems(prev => [...prev, newMedia]);
    setIsCameraModalOpen(false);
  };

  const removeMedia = (id: string) => {
    setMediaItems(prev => prev.filter(m => m.id !== id));
  };

  const handleContinue = async () => {
    // Call the callback with selected media files if any
    if (mediaItems.length > 0 && onMediaFilesSelected) {
      const files = mediaItems.map(m => m.file);
      onMediaFilesSelected(files);
    }

    onNext();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Adjuntar Multimedia
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Opcional: Adjunta fotos o documentos
        </p>
      </div>

      {/* Camera Modal */}
      <CameraModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCapture={handleCapturedPhoto}
      />

      {/* Upload Buttons */}
      {!isCameraModalOpen && (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-6 rounded-3xl border-2 border-dashed border-blue-300 bg-blue-50 hover:bg-blue-100 transition-all flex flex-col items-center gap-2"
          >
            <Upload className="w-8 h-8 text-blue-600" />
            <span className="text-sm font-black text-blue-900">Cargar Archivo</span>
            <span className="text-xs text-blue-700">Imagen o PDF</span>
          </button>

          <button
            onClick={startCamera}
            className="p-6 rounded-3xl border-2 border-dashed border-purple-300 bg-purple-50 hover:bg-purple-100 transition-all flex flex-col items-center gap-2"
          >
            <Camera className="w-8 h-8 text-purple-600" />
            <span className="text-sm font-black text-purple-900">Usar Cámara</span>
            <span className="text-xs text-purple-700">Foto</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf"
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>
      )}

      {/* Media Preview Grid */}
      {mediaItems.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">
            {mediaItems.length} archivo{mediaItems.length !== 1 ? 's' : ''} adjuntado{mediaItems.length !== 1 ? 's' : ''}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {mediaItems.map(media => (
              <div key={media.id} className="relative group">
                <div className="bg-slate-100 rounded-2xl overflow-hidden aspect-square flex items-center justify-center border-2 border-slate-300">
                  {media.type === 'image' ? (
                    <img
                      src={media.preview}
                      alt="preview"
                      className="w-full h-full object-cover"
                    />
                  ) : media.type === 'pdf' ? (
                    <div className="flex flex-col items-center gap-2 p-4">
                      <FileText className="w-12 h-12 text-red-600" />
                      <span className="text-xs font-bold text-slate-600 text-center px-2">
                        {media.file.name.substring(0, 20)}...
                      </span>
                    </div>
                  ) : (
                    <ImageIcon className="w-12 h-12 text-slate-400" />
                  )}
                </div>

                {/* Delete Button - Always visible for mobile */}
                <button
                  onClick={() => removeMedia(media.id)}
                  className="absolute -top-2 -right-2 bg-red-600 text-white p-1.5 rounded-full shadow-lg hover:bg-red-700 active:scale-90 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {mediaItems.length === 0 && !isCameraModalOpen && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold mb-2">Sin archivos adjuntos</p>
          <p className="text-xs text-slate-500">
            Puedes adjuntar fotos o documentos, o continuar sin ellos
          </p>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex gap-3">
        <button
          onClick={onPrev}
          className="flex-1 bg-white border-2 border-slate-200 text-slate-900 font-black rounded-3xl py-4 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          Atrás
        </button>
        <button
          onClick={handleContinue}
          disabled={isUploading}
          className="flex-1 bg-blue-600 text-white font-black rounded-3xl py-4 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isUploading ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              Procesando...
            </>
          ) : (
            'Continuar'
          )}
        </button>
      </div>
    </div>
  );
}
