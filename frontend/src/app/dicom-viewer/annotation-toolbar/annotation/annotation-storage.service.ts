// annotation/annotation-storage.service.ts
import { Injectable } from '@angular/core';
import { fabric } from 'fabric';
import { CoordinateService } from '../../services/coordinate.service';

export interface StoredAnnotation {
  rect: fabric.Rect;
  imageCoords: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  sliceIndex: number;
  style: any;
}

@Injectable()
export class AnnotationStorageService {
  private annotations: Map<number, fabric.Object[]> = new Map();

  constructor(private coordinateService: CoordinateService) {}

  /* Annotation'ı saklar*/

  storeAnnotation(
    rect: fabric.Rect,
    sliceIndex: number,
    dicomElement: HTMLElement,
    viewerContainer: Element,
    style: any
  ): string {
    // Image koordinatlarını hesapla
    const imageStart = this.coordinateService.canvasToImageCoords(
      rect.left!,
      rect.top!,
      dicomElement,
      viewerContainer
    );

    const imageEnd = this.coordinateService.canvasToImageCoords(
      rect.left! + rect.width!,
      rect.top! + rect.height!,
      dicomElement,
      viewerContainer
    );

    
    const id = Date.now().toString();
    (rect as any).id = id;

    // Data'yı rect objesine ekle
    rect.data = {
      imageCoords: {
        x: imageStart.x,
        y: imageStart.y,
        width: Math.abs(imageEnd.x - imageStart.x),
        height: Math.abs(imageEnd.y - imageStart.y)
      },
      sliceIndex: sliceIndex,
      style: { ...style }
    };

    
    if (!this.annotations.has(sliceIndex)) {
      this.annotations.set(sliceIndex, []);
    }
    this.annotations.get(sliceIndex)!.push(rect);

    console.log('Annotation stored:', { id, sliceIndex });
    return id;
  }

  /* Belirli bir slice'ın annotation'larını döndürür*/
  getAnnotationsForSlice(sliceIndex: number): fabric.Object[] {
    return this.annotations.get(sliceIndex) || [];
  }

  /* Tüm annotation'ları döndürür*/
  getAllAnnotations(): Map<number, fabric.Object[]> {
    return this.annotations;
  }

  /* Annotation siler*/
  deleteAnnotation(obj: fabric.Object, sliceIndex: number): boolean {
    const sliceAnnotations = this.annotations.get(sliceIndex);
    if (!sliceAnnotations) return false;

    const index = sliceAnnotations.indexOf(obj);
    if (index !== -1) {
      sliceAnnotations.splice(index, 1);
      console.log('Annotation deleted from storage');
      return true;
    }
    return false;
  }

  /* Belirli bir slice'ın tüm annotation'larını siler*/
  clearSliceAnnotations(sliceIndex: number): void {
    this.annotations.delete(sliceIndex);
    console.log('Slice annotations cleared:', sliceIndex);
  }

  /*Tüm annotation'ları siler*/
  clearAllAnnotations(): void {
    this.annotations.clear();
    console.log('All annotations cleared');
  }

  /*Annotation pozisyonlarını günceller (zoom/pan sonrası)*/
  updateAnnotationPositions(
    sliceIndex: number,
    dicomElement: HTMLElement,
    viewerContainer: Element
  ): void {
    const sliceAnnotations = this.getAnnotationsForSlice(sliceIndex);
    
    sliceAnnotations.forEach((annotation: any) => {
      if (annotation.data?.imageCoords) {
        const topLeft = this.coordinateService.imageToCanvasCoords(
          annotation.data.imageCoords.x,
          annotation.data.imageCoords.y,
          dicomElement,
          viewerContainer
        );

        const bottomRight = this.coordinateService.imageToCanvasCoords(
          annotation.data.imageCoords.x + annotation.data.imageCoords.width,
          annotation.data.imageCoords.y + annotation.data.imageCoords.height,
          dicomElement,
          viewerContainer
        );

        annotation.set({
          left: topLeft.x,
          top: topLeft.y,
          width: Math.abs(bottomRight.x - topLeft.x),
          height: Math.abs(bottomRight.y - topLeft.y)
        });
        annotation.setCoords();
      }
    });
  }

  /*Annotation sayısını döndürür*/
  getAnnotationCount(sliceIndex?: number): number {
    if (sliceIndex !== undefined) {
      return this.getAnnotationsForSlice(sliceIndex).length;
    }
    
    let total = 0;
    this.annotations.forEach(annotations => {
      total += annotations.length;
    });
    return total;
  }
}