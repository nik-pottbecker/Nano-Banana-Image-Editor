import React, { useState, useCallback } from 'react';
import { editImage } from './services/geminiService';
import { UploadIcon, SparklesIcon, DownloadIcon, ImageIcon } from './components/icons';

interface OriginalImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
}

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<OriginalImage | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const stripDataUrlPrefix = (dataUrl: string): { base64: string, mimeType: string } => {
    const parts = dataUrl.split(',');
    const mimeType = parts[0].match(/:(.*?);/)?.[1] || 'application/octet-stream';
    const base64 = parts[1];
    return { base64, mimeType };
  };

  const handleImageUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const dataUrl = await fileToDataUrl(file);
        const { base64, mimeType } = stripDataUrlPrefix(dataUrl);
        setOriginalImage({ dataUrl, base64, mimeType });
        setEditedImage(null);
        setError(null);
      } catch (e) {
        setError('Failed to read the image file.');
        console.error(e);
      }
    }
  }, []);

  const handleSubmit = async () => {
    if (!originalImage || !prompt) {
      setError('Please upload an image and enter a prompt.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
      const result = await editImage(originalImage.base64, originalImage.mimeType, prompt);
      setEditedImage(result);
    } catch (e) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('An unknown error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <main className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8 md:mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
            Nano Banana <span className="text-yellow-400">Image Editor</span>
          </h1>
          <p className="text-lg text-gray-400">
            Edit product photos with text prompts using Gemini 2.5 Flash Image.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Controls Panel */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg flex flex-col space-y-6">
            <div>
              <label className="text-lg font-semibold mb-2 block text-gray-300">1. Upload Image</label>
              <label
                htmlFor="file-upload"
                className="flex items-center justify-center w-full px-4 py-3 bg-gray-700 text-gray-300 rounded-md cursor-pointer hover:bg-gray-600 transition-colors duration-300"
              >
                <UploadIcon />
                <span className="ml-3">{originalImage ? 'Change Image' : 'Select an image'}</span>
              </label>
              <input id="file-upload" type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
            </div>

            <div>
              <label htmlFor="prompt" className="text-lg font-semibold mb-2 block text-gray-300">2. Describe Your Edit</label>
              <textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., Remove the background and make it pure white"
                className="w-full h-32 p-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-colors"
                disabled={!originalImage}
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={isLoading || !originalImage || !prompt}
              className="w-full flex items-center justify-center py-3 px-6 bg-yellow-500 text-gray-900 font-bold rounded-md hover:bg-yellow-400 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <SparklesIcon />
                  <span className="ml-2">Generate Image</span>
                </>
              )}
            </button>
            {error && <p className="text-red-400 text-center">{error}</p>}
          </div>

          {/* Image Display */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ImagePanel title="Original" imageSrc={originalImage?.dataUrl} />
            <ImagePanel title="Edited" imageSrc={editedImage} isLoading={isLoading} />
          </div>
        </div>
      </main>
    </div>
  );
};

interface ImagePanelProps {
  title: string;
  imageSrc: string | null | undefined;
  isLoading?: boolean;
}

const ImagePanel: React.FC<ImagePanelProps> = ({ title, imageSrc, isLoading = false }) => {
  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow-lg flex flex-col">
      <h3 className="text-xl font-semibold mb-4 text-center text-gray-300">{title}</h3>
      <div className="aspect-square w-full bg-gray-700/50 rounded-md flex items-center justify-center flex-grow relative">
        {isLoading && (
           <div className="absolute inset-0 flex items-center justify-center bg-gray-800/50">
             <div className="w-16 h-16 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
           </div>
        )}
        {!isLoading && !imageSrc && (
          <div className="text-center text-gray-500">
            <ImageIcon />
            <p className="mt-2">{title === 'Original' ? 'Upload an image to start' : 'Your result will appear here'}</p>
          </div>
        )}
        {imageSrc && <img src={imageSrc} alt={title} className="object-contain w-full h-full rounded-md" />}
      </div>
      {title === 'Edited' && imageSrc && (
        <a
          href={imageSrc}
          download="edited-image.png"
          className="mt-4 w-full flex items-center justify-center py-2 px-4 bg-green-600 text-white font-semibold rounded-md hover:bg-green-500 transition-colors duration-300"
        >
          <DownloadIcon />
          <span className="ml-2">Download</span>
        </a>
      )}
    </div>
  );
};


export default App;
