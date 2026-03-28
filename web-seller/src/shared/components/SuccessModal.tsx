'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle, Share2, Home, X } from 'lucide-react';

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
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 animate-fadeIn"></div>

      {/* Modal Content */}
      <div className="fixed inset-0 flex items-center justify-center p-6 z-50">
        <div className="w-full max-w-sm animate-scaleIn">
          {/* Background Container */}
          <div className="glass rounded-3xl p-8 backdrop-blur-xl border border-white/10 shadow-2xl shadow-emerald-500/20 relative overflow-hidden">
            {/* Gradient Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent"></div>

            {/* Content */}
            <div className="relative z-10 text-center space-y-6">
              {/* Success Icon */}
              <div className="flex justify-center">
                <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full shadow-lg shadow-emerald-500/40 animate-scaleIn">
                  <CheckCircle className="w-12 h-12 text-white animate-fadeIn" style={{ animationDelay: '0.3s' }} />
                </div>
              </div>

              {/* Text */}
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-white uppercase tracking-tighter leading-tight">
                  {type}
                </h2>
                <p className="text-sm text-emerald-200 font-bold uppercase tracking-widest">
                  ¡EXITOSA!
                </p>
              </div>

              {/* Message */}
              <p className="text-slate-300 text-sm leading-relaxed font-medium">
                Tu operación fue procesada con éxito en el servidor
              </p>

              {/* Action Buttons */}
              <div className="space-y-3 pt-4">
                {/* Share Button */}
                {(showShare || onShare) && (
                  <button
                    onClick={showShare ? handleShare : onShare}
                    className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:shadow-lg hover:shadow-emerald-500/50 text-white font-bold rounded-xl p-4 transition-all duration-300 relative overflow-hidden group uppercase tracking-wider text-sm"
                  >
                    {/* Shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></div>
                    <Share2 className="w-5 h-5 relative z-10" />
                    <span className="relative z-10">Compartir Comprobante</span>
                  </button>
                )}

                {/* Home Button */}
                <Link href="/home" className="block w-full">
                  <button className="w-full flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold rounded-xl p-4 transition-all duration-300 relative overflow-hidden group uppercase tracking-wider text-sm">
                    {/* Shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></div>
                    <Home className="w-5 h-5 relative z-10" />
                    <span className="relative z-10">Volver al Inicio</span>
                  </button>
                </Link>

                {/* Close Button */}
                <button
                  onClick={onClose}
                  className="w-full text-slate-400 hover:text-slate-300 p-3 font-bold uppercase text-xs tracking-wider transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
