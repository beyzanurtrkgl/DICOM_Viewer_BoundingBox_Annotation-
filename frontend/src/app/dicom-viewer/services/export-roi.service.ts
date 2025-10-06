//services export-roi.service
import { Injectable } from '@angular/core';
import * as cornerstone from 'cornerstone-core';
import { fabric } from 'fabric';

export interface ExportOptions {
  includeAnnotations?: boolean;
  quality?: number; // 0.0 - 1.0
  format?: 'jpeg' | 'png';
  filename?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ExportROIService {

  /* Seçili annotation'ı (ROI) JPEG olarak export eder*/
  exportROI(
    dicomElement: HTMLElement,
    fabricCanvas: fabric.Canvas,
    selectedObject: fabric.Object,
    options: ExportOptions = {}
  ): void {
    try {
      const {
        includeAnnotations = true,
        quality = 0.95,
        format = 'jpeg',
        filename = `roi-export-${Date.now()}`
      } = options;

      // Seçili objenin koordinatlarını al
      const left = selectedObject.left || 0;
      const top = selectedObject.top || 0;
      const width = (selectedObject.width || 0) * (selectedObject.scaleX || 1);
      const height = (selectedObject.height || 0) * (selectedObject.scaleY || 1);

      // Cornerstone viewport bilgilerini al
      const enabledElement = cornerstone.getEnabledElement(dicomElement);
      const viewport = enabledElement.viewport;
      const image = enabledElement.image;

      if (!image) {
        console.error('DICOM görüntüsü bulunamadı');
        return;
      }


      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        console.error('Canvas context oluşturulamadı');
        return;
      }

      // Export boyutlarını ayarla
      canvas.width = Math.ceil(width);
      canvas.height = Math.ceil(height);


      const dicomRect = dicomElement.getBoundingClientRect();
      const dicomCanvas = dicomElement.querySelector('canvas') as HTMLCanvasElement;

      if (!dicomCanvas) {
        console.error('DICOM canvas bulunamadı');
        return;
      }

      // ROI alanını DICOM canvas'tan kopyala
      ctx.drawImage(
        dicomCanvas,
        left, top, width, height,
        0, 0, canvas.width, canvas.height
      );

      // Annotation'ları dahil et (istenirse)
      if (includeAnnotations) {
        this.drawAnnotationOnCanvas(ctx, selectedObject, 0, 0);
      }

      // Canvas'ı indirilebilir formata çevir
      const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob((blob) => {
        if (!blob) {
          console.error('Blob oluşturulamadı');
          return;
        }

        // İndir
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        console.log(`ROI başarıyla export edildi: ${link.download}`);
      }, mimeType, quality);

    } catch (error) {
      console.error('ROI export hatası:', error);
      throw error;
    }
  }

  /* Annotation çizimini canvas üzerine ekler*/
  private drawAnnotationOnCanvas(
    ctx: CanvasRenderingContext2D,
    obj: fabric.Object,
    offsetX: number,
    offsetY: number
  ): void {
    const left = (obj.left || 0) - offsetX;
    const top = (obj.top || 0) - offsetY;
    const width = (obj.width || 0) * (obj.scaleX || 1);
    const height = (obj.height || 0) * (obj.scaleY || 1);


    const strokeColor = obj.stroke || '#ff6b6b';
    const strokeWidth = obj.strokeWidth || 2;
    const strokeDashArray = (obj as any).strokeDashArray || [];

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;

    if (strokeDashArray.length > 0) {
      ctx.setLineDash(strokeDashArray);
    }

    ctx.strokeRect(left, top, width, height);
    ctx.setLineDash([]);
  }

  /*Tüm ekranı (full viewport) export eder */
  exportFullViewport(
    dicomElement: HTMLElement,
    fabricCanvas: fabric.Canvas,
    options: ExportOptions = {}
  ): void {
    try {
      const {
        includeAnnotations = true,
        quality = 0.95,
        format = 'jpeg',
        filename = `viewport-export-${Date.now()}`
      } = options;

      const dicomCanvas = dicomElement.querySelector('canvas') as HTMLCanvasElement;

      if (!dicomCanvas) {
        console.error('DICOM canvas bulunamadı');
        return;
      }


      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        console.error('Canvas context oluşturulamadı');
        return;
      }

      canvas.width = dicomCanvas.width;
      canvas.height = dicomCanvas.height;


      ctx.drawImage(dicomCanvas, 0, 0);


      if (includeAnnotations) {
        const objects = fabricCanvas.getObjects();
        objects.forEach(obj => {
          if (!obj.excludeFromExport) {
            this.drawAnnotationOnCanvas(ctx, obj, 0, 0);
          }
        });
      }


      const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob((blob) => {
        if (!blob) return;

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        console.log(`Viewport başarıyla export edildi: ${link.download}`);
      }, mimeType, quality);

    } catch (error) {
      console.error('Viewport export hatası:', error);
      throw error;
    }
  }

  /* Seçili alanı metadata ile birlikte export eder (JSON + Image)*/
  exportROIWithMetadata(
    dicomElement: HTMLElement,
    fabricCanvas: fabric.Canvas,
    selectedObject: fabric.Object,
    sliceIndex: number,
    options: ExportOptions = {}
  ): void {
    try {
      console.log('=== METADATA EXPORT BAŞLIYOR ===');


      const enabledElement = cornerstone.getEnabledElement(dicomElement);
      const viewport = enabledElement.viewport;
      const image = enabledElement.image;

      const metadata = {
        timestamp: new Date().toISOString(),
        sliceIndex: sliceIndex,
        roi: {
          x: selectedObject.left || 0,
          y: selectedObject.top || 0,
          width: (selectedObject.width || 0) * (selectedObject.scaleX || 1),
          height: (selectedObject.height || 0) * (selectedObject.scaleY || 1)
        },
        viewport: {
          windowWidth: viewport.voi.windowWidth,
          windowCenter: viewport.voi.windowCenter,
          scale: viewport.scale,
          translation: viewport.translation
        },
        image: {
          width: image.width,
          height: image.height,
          minPixelValue: image.minPixelValue,
          maxPixelValue: image.maxPixelValue
        }
      };

      console.log('Metadata hazırlandı:', metadata);

      // Metadata'yı JSON olarak indir
      const jsonBlob = new Blob([JSON.stringify(metadata, null, 2)], {
        type: 'application/json'
      });
      console.log('JSON Blob oluşturuldu, boyut:', jsonBlob.size);

      const jsonUrl = URL.createObjectURL(jsonBlob);
      console.log('JSON URL:', jsonUrl);

      const jsonLink = document.createElement('a');
      jsonLink.href = jsonUrl;
      jsonLink.download = `${options.filename || 'roi-export'}-metadata.json`;

      console.log('JSON indirme linki oluşturuldu:', jsonLink.download);


      document.body.appendChild(jsonLink);
      console.log('Link DOM\'a eklendi');

      jsonLink.click();
      console.log('Link tıklandı');

      // Cleanup
      setTimeout(() => {
        document.body.removeChild(jsonLink);
        URL.revokeObjectURL(jsonUrl);
        console.log('JSON link temizlendi');
      }, 100);

      // Görsel export (gecikme ile)
      setTimeout(() => {
        console.log('Görsel export başlatılıyor...');
        this.exportROI(dicomElement, fabricCanvas, selectedObject, options);
      }, 300);

    } catch (error) {
      console.error('ROI metadata export hatası:', error);
      alert('Metadata export hatası: ' + error);
      throw error;
    }
  }
}