'use client';

import React, { useRef, useEffect, useState } from 'react';
import { X, Loader, RotateCw } from 'lucide-react';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}

type FacingMode = 'user' | 'environment';

interface CameraDevice {
  id: string;
  label: string;
  facing: FacingMode;
}

export function CameraModal({ isOpen, onClose, onCapture }: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [availableCameras, setAvailableCameras] = useState<CameraDevice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Detect available cameras on component mount
  useEffect(() => {
    if (!isOpen) return;

    const detectCameras = async () => {
      try {
        setIsLoading(true);

        // First request permission
        const tempStream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });

        // Stop it immediately
        tempStream.getTracks().forEach(track => track.stop());

        // Now enumerate devices
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices
          .filter(device => device.kind === 'videoinput')
          .map((device, index) => {
            // Try to detect facing mode from label or use index
            const label = device.label.toLowerCase();
            let facing: FacingMode = 'environment';

            if (
              label.includes('front') ||
              label.includes('selfie') ||
              label.includes('cara')
            ) {
              facing = 'user';
            } else if (
              label.includes('back') ||
              label.includes('rear') ||
              label.includes('trasera')
            ) {
              facing = 'environment';
            } else if (index === 0) {
              facing = 'user'; // First camera is usually front
            }

            return {
              id: device.deviceId,
              label: device.label || `Cámara ${index + 1}`,
              facing,
            };
          });

        setAvailableCameras(cameras);

        if (cameras.length > 0) {
          // Default to back camera if available, otherwise front
          const backCamera = cameras.find(c => c.facing === 'environment');
          const defaultCamera = backCamera || cameras[0];
          setSelectedCameraId(defaultCamera.id);
          setFacingMode(defaultCamera.facing);
        }
      } catch (err) {
        console.error('Error detecting cameras:', err);
        alert('No se pudo acceder a la cámara');
      } finally {
        setIsLoading(false);
      }
    };

    detectCameras();
  }, [isOpen]);

  // Start camera stream when selected camera ID changes
  useEffect(() => {
    if (!isOpen || !selectedCameraId) return;

    const startCamera = async () => {
      try {
        setIsLoading(true);

        // Stop existing stream
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }

        const newStream = await navigator.mediaDevices.getUserMedia({
          video: {
            deviceId: { exact: selectedCameraId },
            facingMode,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
          setStream(newStream);
        }
      } catch (err) {
        console.error('Error starting camera:', err);
        alert('Error al acceder a la cámara seleccionada');
      } finally {
        setIsLoading(false);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [selectedCameraId, facingMode, isOpen]);

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const context = canvasRef.current.getContext('2d');
    if (!context) return;

    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;

    context.drawImage(videoRef.current, 0, 0);

    canvasRef.current.toBlob(blob => {
      if (blob) {
        const file = new File([blob], `photo_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        onCapture(file);
        handleClose();
      }
    });
  };

  const handleSwitchCamera = () => {
    if (availableCameras.length <= 1) return;

    // Find next camera with different facing mode
    const otherCameras = availableCameras.filter(
      c => c.id !== selectedCameraId
    );

    if (otherCameras.length > 0) {
      const nextCamera = otherCameras[0];
      setSelectedCameraId(nextCamera.id);
      setFacingMode(nextCamera.facing);
    }
  };

  const handleClose = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    setStream(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <h3 className="text-lg font-black text-slate-900">Capturar Foto</h3>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-slate-100 rounded-xl transition-all"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Camera View */}
        <div className="space-y-4 p-4">
          {isLoading ? (
            <div className="bg-slate-900 rounded-2xl aspect-video flex items-center justify-center">
              <Loader className="w-8 h-8 text-white animate-spin" />
            </div>
          ) : (
            <div className="bg-slate-900 rounded-2xl overflow-hidden aspect-video">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Camera Selection Info */}
          {availableCameras.length > 0 && (
            <div className="p-3 bg-slate-50 rounded-2xl text-sm">
              <p className="text-xs font-bold text-slate-600 uppercase mb-2">
                Cámaras Detectadas: {availableCameras.length}
              </p>
              <div className="space-y-1">
                {availableCameras.map(camera => (
                  <div
                    key={camera.id}
                    className={`text-xs px-3 py-2 rounded-lg transition-all ${
                      selectedCameraId === camera.id
                        ? 'bg-blue-100 text-blue-900 font-bold'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {camera.label}
                    {camera.facing === 'user' && ' (Frontal)'}
                    {camera.facing === 'environment' && ' (Trasera)'}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="space-y-3">
            {/* Switch Camera Button */}
            {availableCameras.length > 1 && (
              <button
                onClick={handleSwitchCamera}
                disabled={isLoading}
                className="w-full p-3 border-2 border-slate-300 text-slate-700 rounded-2xl font-bold uppercase tracking-widest hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <RotateCw className="w-5 h-5" />
                Cambiar Cámara
              </button>
            )}

            {/* Capture Button */}
            <button
              onClick={handleCapture}
              disabled={isLoading}
              className="w-full p-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              📷 Capturar Foto
            </button>

            {/* Cancel Button */}
            <button
              onClick={handleClose}
              className="w-full p-3 bg-slate-200 text-slate-700 rounded-2xl font-bold uppercase tracking-widest hover:bg-slate-300 active:scale-95 transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>

      {/* Hidden canvas for capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
