
export const processWatermark = async (base64OrUrl: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('No context');

      // Draw original image
      ctx.drawImage(img, 0, 0);

      // Setup watermark style
      const fontSize = Math.max(20, Math.floor(canvas.width * 0.03));
      ctx.font = `bold ${fontSize}px Inter, sans-serif`;
      ctx.shadowBlur = 4;
      ctx.shadowColor = "rgba(0,0,0,0.5)";

      // Top Left: "MK"
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      ctx.fillText("MK", 20, fontSize + 20);

      // Bottom Right: "Created with MK"
      const text = "Created with MK";
      const textWidth = ctx.measureText(text).width;
      ctx.fillText(text, canvas.width - textWidth - 20, canvas.height - 20);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = base64OrUrl;
  });
};

export const downloadImage = (dataUrl: string, filename: string = 'mk-ai-image.png') => {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
