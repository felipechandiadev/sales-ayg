'use client';

/**
 * Step 4: Attach Payment Proof
 * Allows user to upload images or documents proving the payment
 */

import React, { useRef, useState } from 'react';
import { Upload, Camera, X, FileText, Image as ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { CameraModal } from '@/features/nueva-venta/components/CameraModal';

interface Step4AttachMediaProps {
  onMediaFilesSelected?: (mediaIds: string[]) => void;
  onNext: () => void;
  onPrevious: () => void;
}

interface MediaPreview {
  id: string;
  file: File;
  preview: string;
  type: 'image' | 'pdf' | 'other';
  uploaded?: boolean;
}

export function Step4AttachMedia({
  onMediaFilesSelected,
  onNext,
  onPrevious,
}: Step4AttachMediaProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mediaItems, setMediaItems] = useState<MediaPreview[]>([]);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);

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
          uploaded: false,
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
      uploaded: false,
    };
    setMediaItems(prev => [...prev, newMedia]);
    setIsCameraModalOpen(false);
  };

  const removeMedia = (id: string) => {
    setMediaItems(prev => prev.filter(m => m.id !== id));
  };

  const handleContinue = async () => {
    // For now, just pass the count of media files
    // In a real implementation, we would upload these files to backend first
    if (mediaItems.length > 0 && onMediaFilesSelected) {
      // Convert to media IDs (in real app, would upload first)
      const mediaIds = mediaItems.map(m => m.id);
      onMediaFilesSelected(mediaIds);
    }

    onNext();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Comprobante de Pago
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Opcional: Adjunta foto o comprobante del pago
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

                {/* Delete Button */}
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
          <p className="text-slate-600 font-bold mb-2">Sin comprobantes adjuntos</p>
          <p className="text-xs text-slate-500">
            Puedes adjuntar comprobantes o continuar sin ellos
          </p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-3">
        <button
          onClick={onPrevious}
          className="flex-1 bg-slate-200 text-slate-900 p-4 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
        >
          <ChevronLeft className="w-5 h-5" /> Atrás
        </button>
        <button
          onClick={handleContinue}
          className="flex-1 bg-blue-600 text-white p-4 rounded-2xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
        >
          Continuar <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
