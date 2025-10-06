// /annotation/annotation-canvas.service.ts
import { Injectable } from '@angular/core';
import { fabric } from 'fabric';

export type CanvasMode = 'annotation' | 'select' | 'disabled';

@Injectable()
export class AnnotationCanvasService {
  private fabricCanvas: fabric.Canvas | null = null;
  private currentMode: CanvasMode = 'disabled';

  initializeCanvas(canvasElement: HTMLCanvasElement): fabric.Canvas {
    this.fabricCanvas = new fabric.Canvas(canvasElement, {
      isDrawingMode: false,
      selection: false,
      preserveObjectStacking: true,
      backgroundColor: 'transparent',
      renderOnAddRemove: true,
      enableRetinaScaling: false
    });

    console.log('Fabric canvas initialized');
    return this.fabricCanvas;
  }

  getCanvas(): fabric.Canvas | null {
    return this.fabricCanvas;
  }

  syncCanvasSize(viewerContainer: Element): void {
    if (!this.fabricCanvas) return;

    const containerRect = viewerContainer.getBoundingClientRect();
    const width = containerRect.width;
    const height = containerRect.height;
    
    this.fabricCanvas.setDimensions({ width, height });
    console.log('Fabric canvas synced:', { width, height });
  }

  setMode(mode: CanvasMode, canvasElement?: HTMLCanvasElement): void {
    if (!this.fabricCanvas) return;

    this.currentMode = mode;

    switch (mode) {
      case 'annotation':
        this.fabricCanvas.selection = false;
        this.fabricCanvas.defaultCursor = 'crosshair';
        this.fabricCanvas.forEachObject(obj => {
          if (!obj.excludeFromExport) {
            obj.selectable = false;
            obj.evented = false;
          }
        });
        if (canvasElement) {
          canvasElement.style.pointerEvents = 'auto';
          canvasElement.style.cursor = 'crosshair';
        }
        console.log('Canvas mode: annotation');
        break;
        
      case 'select':
        // KRITIK: Selection'ı MUTLAKA true yap
        this.fabricCanvas.selection = true;
        this.fabricCanvas.defaultCursor = 'default';
        this.fabricCanvas.hoverCursor = 'move';
        
        // Tüm annotation objeleri seçilebilir yap
        this.fabricCanvas.forEachObject(obj => {
          if (!obj.excludeFromExport) {
            obj.selectable = true;
            obj.evented = true;
            obj.hoverCursor = 'move';
            obj.hasControls = true;
            obj.hasBorders = true;
            obj.lockRotation = true;
          }
        });
        
        if (canvasElement) {
          canvasElement.style.pointerEvents = 'auto';
          canvasElement.style.cursor = 'default';
        }
        
        // DEBUG: Canvas durumunu kontrol et
        console.log('Canvas mode: select - all objects selectable');
        console.log('Canvas selection enabled:', this.fabricCanvas.selection);
        console.log('Canvas interactive:', this.fabricCanvas.interactive);
        break;
        
      case 'disabled':
      default:
        this.fabricCanvas.selection = false;
        this.fabricCanvas.defaultCursor = 'default';
        this.fabricCanvas.forEachObject(obj => {
          obj.selectable = false;
          obj.evented = false;
        });
        if (canvasElement) {
          canvasElement.style.pointerEvents = 'none';
        }
        console.log('Canvas mode: disabled');
        break;
    }

    this.fabricCanvas.renderAll();
  }

  clearCanvas(): void {
    if (!this.fabricCanvas) return;
    this.fabricCanvas.clear();
    this.fabricCanvas.renderAll();
  }

  addObject(obj: fabric.Object): void {
    if (!this.fabricCanvas) return;
    
    console.log('[AC] addObject called for id:', (obj as any).id);

    // Default özellikler
    obj.selectable = true;
    obj.evented = true;
    obj.hoverCursor = 'move';

    this.fabricCanvas.add(obj);
    
    console.log('[AC] addObject - after add. total:', this.fabricCanvas.getObjects().length);
    
    this.fabricCanvas.renderAll();
  }

  removeObject(obj: fabric.Object): void {
    if (!this.fabricCanvas) return;
  
    console.log('[AC] removeObject - trying to remove', (obj as any).id || obj);
    const before = this.fabricCanvas.getObjects().length;
  
    this.fabricCanvas.remove(obj);
  
    console.log('[AC] removeObject - removed. before:', before, 'after:', this.fabricCanvas.getObjects().length);
  
    this.fabricCanvas.renderAll();
  } 

  render(): void {
    if (!this.fabricCanvas) return;
    this.fabricCanvas.renderAll();
  }

  getActiveObject(): fabric.Object | null | undefined {
    if (!this.fabricCanvas) return undefined;
    return this.fabricCanvas.getActiveObject();
  }

  discardActiveObject(): void {
    if (!this.fabricCanvas) return;
    this.fabricCanvas.discardActiveObject();
    this.fabricCanvas.renderAll();
  }

  on(eventName: string, handler: (e: fabric.IEvent) => void): void {
    if (!this.fabricCanvas) return;
    this.fabricCanvas.on(eventName, handler);
  }

  off(eventName: string, handler?: (e: fabric.IEvent) => void): void {
    if (!this.fabricCanvas) return;
    this.fabricCanvas.off(eventName, handler);
  }

  dispose(): void {
    if (this.fabricCanvas) {
      this.fabricCanvas.dispose();
      this.fabricCanvas = null;
    }
  }

  getObjects(): fabric.Object[] {
    if (!this.fabricCanvas) return [];
    return this.fabricCanvas.getObjects();
  }

  forEachObject(callback: (obj: fabric.Object) => void): void {
    if (!this.fabricCanvas) return;
    this.fabricCanvas.forEachObject(callback);
  }
}