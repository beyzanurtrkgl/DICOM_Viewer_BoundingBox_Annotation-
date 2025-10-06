//annotation/annotation-drawing.service.ts
import { Injectable } from '@angular/core';
import { fabric } from 'fabric';

export interface AnnotationStyle {
  lineType: 'solid' | 'dashed';
  color: string;
  width: number;
}

export interface DrawingState {
  isDrawing: boolean;
  startPoint: { x: number, y: number } | null;
  currentRect: fabric.Rect | null;
}

@Injectable()
export class AnnotationDrawingService {
  private drawingState: DrawingState = {
    isDrawing: false,
    startPoint: null,
    currentRect: null
  };

  private currentStyle: AnnotationStyle = {
    lineType: 'solid',
    color: '#ff6b6b',
    width: 2
  };

  /* Stil güncelle*/
  updateStyle(style: AnnotationStyle): void {
    this.currentStyle = style;
  }

  /* Çizim durumunu döndürür*/

  getDrawingState(): DrawingState {
    return this.drawingState;
  }

  /**Çizim başlat*/

  startDrawing(coords: { x: number, y: number }): fabric.Rect {
    this.drawingState.isDrawing = true;
    this.drawingState.startPoint = coords;

    const rect = new fabric.Rect({
      left: coords.x,
      top: coords.y,
      width: 1,
      height: 1,
      fill: this.currentStyle.color + '33', 
      stroke: this.currentStyle.color,
      strokeWidth: this.currentStyle.width,
      strokeDashArray: this.currentStyle.lineType === 'dashed' ? [5, 5] : undefined,
      selectable: false,
      evented: false,
      opacity: 1,
      hasControls: false,
      hasBorders: false,
      visible: true
    });

    this.drawingState.currentRect = rect;
    console.log('Drawing started at:', coords);
    return rect;
  }

  /* Çizim güncelle*/

  updateDrawing(coords: { x: number, y: number }): void {
    if (!this.drawingState.isDrawing || !this.drawingState.currentRect || !this.drawingState.startPoint) {
      return;
    }

    const width = coords.x - this.drawingState.startPoint.x;
    const height = coords.y - this.drawingState.startPoint.y;
    
    const left = width > 0 ? this.drawingState.startPoint.x : coords.x;
    const top = height > 0 ? this.drawingState.startPoint.y : coords.y;

    this.drawingState.currentRect.set({
      left: left,
      top: top,
      width: Math.abs(width),
      height: Math.abs(height)
    });
  }

  /*Çizim bitir ve annotation verisi döndür*/
  finishDrawing(coords: { x: number, y: number }, sliceIndex: number): {
    rect: fabric.Rect | null,
    annotation: any | null,
    isValid: boolean
  } {
    if (!this.drawingState.isDrawing || !this.drawingState.currentRect || !this.drawingState.startPoint) {
      this.cancelDrawing();
      return { rect: null, annotation: null, isValid: false };
    }

    const width = Math.abs(coords.x - this.drawingState.startPoint.x);
    const height = Math.abs(coords.y - this.drawingState.startPoint.y);

    if (width < 5 || height < 5) {
      console.log('Rectangle too small, invalid');
      const rect = this.drawingState.currentRect;
      this.cancelDrawing();
      return { rect, annotation: null, isValid: false };
    }

    // Final stil ayarları
    this.drawingState.currentRect.set({
      fill: this.currentStyle.color + '33',
      opacity: 1
    });

    const rect = this.drawingState.currentRect;
    const annotation = {
      rect: rect,
      canvasCoords: {
        left: rect.left!,
        top: rect.top!,
        width: rect.width!,
        height: rect.height!
      },
      sliceIndex: sliceIndex,
      style: { ...this.currentStyle }
    };

    console.log('Drawing finished:', annotation);

    // State'i temizle
    this.drawingState = {
      isDrawing: false,
      startPoint: null,
      currentRect: null
    };

    return { rect, annotation, isValid: true };
  }

  /*Çizimi iptal et*/
  
  cancelDrawing(): fabric.Rect | null {
    const rect = this.drawingState.currentRect;
    
    this.drawingState = {
      isDrawing: false,
      startPoint: null,
      currentRect: null
    };

    return rect;
  }

  /*Silme butonu oluştur*/

  createDeleteButton(obj: fabric.Object): { btn: fabric.Circle, text: fabric.Text } {
    const deleteBtn = new fabric.Circle({
      left: obj.left! + obj.width! - 10,
      top: obj.top! - 10,
      radius: 10,
      fill: '#ff4444',
      stroke: '#ffffff',
      strokeWidth: 2,
      selectable: false,
      evented: true,
      excludeFromExport: true
    });

    const deleteText = new fabric.Text('×', {
      left: obj.left! + obj.width! - 10,
      top: obj.top! - 10,
      fontSize: 14,
      fill: 'white',
      fontWeight: 'bold',
      originX: 'center',
      originY: 'center',
      selectable: false,
      evented: false,
      excludeFromExport: true
    });

    return { btn: deleteBtn, text: deleteText };
  }
}