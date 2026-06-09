import React, { useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, CheckCircle2 } from 'lucide-react';
import { Button } from './ui/Button';

interface ScannerProps {
  onScanComplete: (result: any) => void;
}

export const Scanner: React.FC<ScannerProps> = ({ onScanComplete }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const startCamera = async () => {
    try {
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: { ideal: 'environment' } } 
        });
      } catch (err) {
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: true 
        });
      }
      setStream(mediaStream);
      setError('');
    } catch (err) {
      setError('Could not access camera. Please allow camera permissions or upload a photo.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current) return;
    
    setIsScanning(true);
    try {
      const width = videoRef.current.videoWidth;
      const height = videoRef.current.videoHeight;
      
      if (width === 0 || height === 0) {
        throw new Error('Camera not fully initialized. Please try again.');
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const imageBase64 = canvas.toDataURL('image/jpeg', 0.8);
        
        if (!imageBase64 || imageBase64 === 'data:,') {
          throw new Error('Failed to capture image. Please try again.');
        }

        const response = await fetch('/api/analyze-foot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64 })
        });
        
        if (!response.ok) throw new Error('Analysis failed');
        const data = await response.json();
        onScanComplete(data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to analyze scan. Please try again.');
    } finally {
      setIsScanning(false);
      stopCamera();
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const imageBase64 = e.target?.result as string;
      try {
        const response = await fetch('/api/analyze-foot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64 })
        });
        
        if (!response.ok) throw new Error('Analysis failed');
        const data = await response.json();
        onScanComplete(data);
      } catch (err) {
        setError('Failed to analyze scan. Please try again.');
      } finally {
        setIsScanning(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto space-y-6">
      <div className="relative w-full aspect-[3/4] bg-slate-900/50 rounded-3xl overflow-hidden border border-slate-800 flex items-center justify-center">
        {stream ? (
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline
            muted 
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="text-center p-6 flex flex-col items-center text-slate-500">
            <Camera className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-sm">Position your bare foot prominently in the frame.</p>
          </div>
        )}

        {isScanning && (
          <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center text-blue-400 backdrop-blur-sm">
            <RefreshCw className="w-10 h-10 animate-spin mb-4" />
            <p className="font-bold text-sm uppercase tracking-wider animate-pulse">Analyzing Arch Data...</p>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl w-full text-xs font-medium">
          {error}
        </div>
      )}

      <div className="flex flex-col w-full gap-3">
        {!stream ? (
          <>
            <Button onClick={startCamera} className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider">
              <Camera className="w-4 h-4 mr-2" />
              Open Camera
            </Button>
            <div className="relative">
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Button as="div" className="w-full h-12 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider border border-slate-700">
                <Upload className="w-4 h-4 mr-2" />
                Upload Photo
              </Button>
            </div>
          </>
        ) : (
          <Button onClick={captureAndAnalyze} disabled={isScanning} className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Capture & Analyze
          </Button>
        )}
      </div>
    </div>
  );
};
