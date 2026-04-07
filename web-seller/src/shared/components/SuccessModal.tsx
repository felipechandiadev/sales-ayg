'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle, Share2, Home } from 'lucide-react';

interface SuccessModalProps {
  type: string;
  onClose: () => void;
  onShare?: () => void;
  showShare?: boolean;
}

export function SuccessModal({
  type,
  onClose,
  onShare,
  showShare = false,
}: SuccessModalProps) {
  const handleShare = () => {
    const text = `${type} EXITOSA\nProcesado con éxito en el servidor - Sales AYG`;

    if (navigator.share) {
      navigator
        .share({
          title: type,
          text: text,
          url: window.location.href,
        })
        .catch(console.error);
    } else {
      alert(text);
    }
  };

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"></div>

      {/* Modal Content */}
      <div className="fixed inset-0 flex items-center justify-center p-6 z-50">
        <div className="w-full max-w-sm">
          {/* Background Container */}
          <div className="bg-white rounded-3xl p-8 shadow-2xl">
            {/* Content */}
            <div className="text-center space-y-6">
              {/* Success Icon */}
              <div className="flex justify-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
              </div>

              {/* Text */}
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-slate-900 uppercase">
                  {type}
                </h2>
                <p className="text-xs text-green-600 font-bold uppercase tracking-widest">
                  ¡EXITOSA!
                </p>
              </div>

              {/* Message */}
              <p className="text-slate-600 text-sm font-bold">
                Tu operación fue procesada con éxito en el servidor
              </p>

              {/* Action Buttons */}
              <div className="space-y-3 pt-4">
                {/* Share Button */}
                {(showShare || onShare) && (
                  <button
                    onClick={showShare ? handleShare : onShare}
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl p-3 transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    Compartir Comprobante
                  </button>
                )}

                {/* Home Button */}
                <Link href="/home" className="block w-full">
                  <button className="w-full flex items-center justify-center gap-2 bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold rounded-2xl p-3 transition-colors">
                    <Home className="w-4 h-4" />
                    Volver al Inicio
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
