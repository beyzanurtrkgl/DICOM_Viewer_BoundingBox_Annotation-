// src/app/dicom-viewer/annotation-toolbar/annotation-toolbar.component.ts
import { Component, EventEmitter, Input, Output, ViewChild, HostListener, OnInit, OnDestroy, NgZone } from '@angular/core';
import { fabric } from 'fabric';
import { AnnotationCanvasService, CanvasMode } from './annotation/annotation-canvas.service';
import { AnnotationDrawingService, AnnotationStyle } from './annotation/annotation-drawing.service';
import { AnnotationStorageService } from './annotation/annotation-storage.service';
import { CoordinateService } from '../services/coordinate.service';
import { AIDetectionComponent } from './ai-detection/ai-detection.component';

export type AnnotationTool = 'annotation' | 'select';


@Component({
  selector: 'app-annotation-toolbar',
  templateUrl: './annotation-toolbar.component.html',
  styleUrls: ['./annotation-toolbar.component.scss'],
  providers: [
    AnnotationCanvasService,
    AnnotationDrawingService,
    AnnotationStorageService
  ]
})
export class AnnotationToolbarComponent implements OnInit, OnDestroy {
  @ViewChild(AIDetectionComponent) aiDetectionComponent!: AIDetectionComponent;

  @Input() selectedTool: AnnotationTool = 'annotation';
  @Input() activeTool: string = 'annotation';
  @Input() currentStyle: AnnotationStyle = { lineType: 'solid', color: '#ff6b6b', width: 2 };
  @Input() fabricCanvasElement: HTMLCanvasElement | null = null;
  @Input() dicomElement: HTMLElement | null = null;
  @Input() currentSlice = 0;
  @Input() totalSlices = 0;

  @Output() toolChanged = new EventEmitter<AnnotationTool>();
  @Output() styleChanged = new EventEmitter<Partial<AnnotationStyle>>();
  @Output() annotationCreated = new EventEmitter<any>();
  @Output() clearAllTriggered = new EventEmitter<void>();

  private isInitialized = false;
  private boundCanvasMouseDown: (e: MouseEvent) => void;
  private boundCanvasMouseMove: (e: MouseEvent) => void;
  private boundCanvasMouseUp: (e: MouseEvent) => void;
  private deleteButtonRefs: Map<fabric.Object, { btn: fabric.Circle, text: fabric.Text }> = new Map();

  constructor(
    private ngZone: NgZone,
    private annotationCanvas: AnnotationCanvasService,
    private annotationDrawing: AnnotationDrawingService,
    private annotationStorage: AnnotationStorageService,
    private coordinateService: CoordinateService
  ) {
    this.boundCanvasMouseDown = this.onCanvasMouseDown.bind(this);
    this.boundCanvasMouseMove = this.onCanvasMouseMove.bind(this);
    this.boundCanvasMouseUp = this.onCanvasMouseUp.bind(this);
  }

  ngOnInit() {
    this.initializeAnnotationSystem();
  }

  ngOnDestroy() {
    this.cleanup();
  }

  // ============= AI DETECTION HANDLERS =============

  onAIDetectionsFound(annotations: fabric.Rect[]) {
    console.log('AI detections alındı:', annotations.length);

    annotations.forEach(rect => {
      this.annotationCanvas.addObject(rect);

      if (this.dicomElement) {
        const viewerContainer = this.dicomElement.closest('.viewer-container')!;
        const id = this.annotationStorage.storeAnnotation(
          rect,
          this.currentSlice,
          this.dicomElement,
          viewerContainer,
          this.currentStyle
        );

        const aiMeta = (rect as any).aiMetadata;

        this.annotationCreated.emit({
          id: id,
          toolType: 'AI-RectangleRoi',
          x: rect.left!,
          y: rect.top!,
          width: rect.width!,
          height: rect.height!,
          sliceIndex: this.currentSlice,
          style: this.currentStyle,
          aiGenerated: true,
          confidence: aiMeta?.confidence,
          label: aiMeta?.label,
          createdAt: new Date()
        });
      }
    });

    this.annotationCanvas.render();
  }

  onAIDetectionStarted() {
    console.log('AI detection başladı...');
  }

  onAIDetectionCompleted(result: any) {
    console.log('AI detection tamamlandı:', result);
    alert(`${result.count} bölge tespit edildi!`);
  }

  onAIDetectionFailed(error: any) {
    console.error('AI detection hatası:', error);
  }

  // ============= INITIALIZATION =============

  initializeAnnotationSystem() {
    if (this.isInitialized || !this.fabricCanvasElement) return;

    try {
      console.log('Initializing annotation system in toolbar...');

      this.annotationCanvas.initializeCanvas(this.fabricCanvasElement);
      this.annotationDrawing.updateStyle(this.currentStyle);

      setTimeout(() => {
        this.syncCanvasSize();
      }, 100);

      this.setupCanvasEventListeners();
      this.setupFabricEventListeners();

      this.isInitialized = true;
      console.log('Annotation system initialized successfully');

      setTimeout(() => {
        this.updateToolMode();
      }, 200);

    } catch (error) {
      console.error('Annotation system initialization error:', error);
    }
  }

  setCanvasAndDicomElements(fabricCanvas: HTMLCanvasElement, dicomElement: HTMLElement) {
    this.fabricCanvasElement = fabricCanvas;
    this.dicomElement = dicomElement;
    this.initializeAnnotationSystem();
  }

  private setupCanvasEventListeners() {
    if (!this.fabricCanvasElement) return;

    this.fabricCanvasElement.addEventListener('mousedown', this.boundCanvasMouseDown);
    this.fabricCanvasElement.addEventListener('mousemove', this.boundCanvasMouseMove);
    this.fabricCanvasElement.addEventListener('mouseup', this.boundCanvasMouseUp);
    this.fabricCanvasElement.addEventListener('mouseleave', this.boundCanvasMouseUp);
  }

  private setupFabricEventListeners() {
    this.annotationCanvas.on('selection:created', this.onFabricSelection.bind(this));
    this.annotationCanvas.on('selection:updated', this.onFabricSelection.bind(this));
    this.annotationCanvas.on('selection:cleared', this.onFabricSelectionCleared.bind(this));
    this.annotationCanvas.on('object:moving', this.onObjectMoving.bind(this));
    this.annotationCanvas.on('object:scaling', this.onObjectMoving.bind(this));
  }

  // ============= TOOL Yönetimi =============

  selectTool(tool: AnnotationTool) {
    this.selectedTool = tool;
    this.toolChanged.emit(tool);
    this.updateToolMode();
  }

  updateToolMode() {
    if (!this.isInitialized) return;

    this.removeDeleteButtons();
    this.annotationCanvas.discardActiveObject();

    let mode: CanvasMode;
    if (this.activeTool === 'annotation' || this.activeTool === 'select') {
      mode = this.activeTool as CanvasMode;

      if (this.fabricCanvasElement) {
        this.fabricCanvasElement.style.pointerEvents = 'auto';
        this.fabricCanvasElement.style.cursor = this.activeTool === 'annotation' ? 'crosshair' : 'default';
        this.fabricCanvasElement.style.zIndex = '20';
      }
    } else {
      mode = 'disabled';

      if (this.fabricCanvasElement) {
        this.fabricCanvasElement.style.pointerEvents = 'none';
        this.fabricCanvasElement.style.cursor = 'default';
      }
    }

    this.annotationCanvas.setMode(mode, this.fabricCanvasElement || undefined);
  }

  // ============= STYLE YÖNETİMİ =============

  updateStyle(styleUpdate: Partial<AnnotationStyle>) {
    this.currentStyle = { ...this.currentStyle, ...styleUpdate };
    this.styleChanged.emit(styleUpdate);
    this.annotationDrawing.updateStyle(this.currentStyle);
  }

  // ============= MOUSE EVENT HANDLERS =============

  private onCanvasMouseDown(event: MouseEvent) {
    if (!this.isInitialized) return;

    if (this.activeTool === 'annotation') {
      event.preventDefault();
      event.stopPropagation();
      this.handleAnnotationMouseDown(event);
    } else if (this.activeTool === 'select') {
      event.preventDefault();
      event.stopPropagation();
      this.handleSelectMouseDown(event);
    }
  }

  private onCanvasMouseMove(event: MouseEvent) {
    if (this.activeTool === 'annotation' && this.isDrawingRect) {
      event.preventDefault();
      event.stopPropagation();
      this.handleAnnotationMouseMove(event);
    }
  }

  private onCanvasMouseUp(event: MouseEvent) {
    if (this.activeTool === 'annotation' && this.isDrawingRect) {
      event.preventDefault();
      event.stopPropagation();
      this.handleAnnotationMouseUp(event);
    }
  }

  // ============= ANNOTATION ÇİZİMİ =============

  private handleAnnotationMouseDown(event: MouseEvent) {
    if (!this.fabricCanvasElement) return;

    const coords = this.coordinateService.getMouseCoords(event, this.fabricCanvasElement);
    const rect = this.annotationDrawing.startDrawing(coords);
    this.annotationCanvas.addObject(rect);
  }

  private handleAnnotationMouseMove(event: MouseEvent) {
    if (!this.fabricCanvasElement) return;

    const coords = this.coordinateService.getMouseCoords(event, this.fabricCanvasElement);
    this.annotationDrawing.updateDrawing(coords);
    this.annotationCanvas.render();
  }

  private handleAnnotationMouseUp(event: MouseEvent) {
    if (!this.fabricCanvasElement || !this.dicomElement) return;

    const coords = this.coordinateService.getMouseCoords(event, this.fabricCanvasElement);
    const result = this.annotationDrawing.finishDrawing(coords, this.currentSlice);

    if (!result.isValid) {
      if (result.rect) {
        this.annotationCanvas.removeObject(result.rect);
      }
      return;
    }

    result.rect!.set({
      selectable: true,
      evented: true,
      hasControls: true,
      hasBorders: true,
      lockRotation: true
    });

    const viewerContainer = this.dicomElement.closest('.viewer-container')!;
    const id = this.annotationStorage.storeAnnotation(
      result.rect!,
      this.currentSlice,
      this.dicomElement,
      viewerContainer,
      result.annotation.style
    );

    this.annotationCreated.emit({
      id: id,
      toolType: 'RectangleRoi',
      x: result.rect!.data.imageCoords.x,
      y: result.rect!.data.imageCoords.y,
      width: result.rect!.data.imageCoords.width,
      height: result.rect!.data.imageCoords.height,
      sliceIndex: this.currentSlice,
      style: result.annotation.style,
      aiGenerated: false,
      createdAt: new Date()
    });

    this.annotationCanvas.render();
  }

  // ============= SELECTION HANDLING =============

  private handleSelectMouseDown(event: MouseEvent) {
    if (!this.fabricCanvasElement) return;

    const canvas = this.annotationCanvas.getCanvas();
    if (!canvas) return;

    const rect = this.fabricCanvasElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const objects = canvas.getObjects();

    for (let i = objects.length - 1; i >= 0; i--) {
      const obj = objects[i];

      if (obj.excludeFromExport && obj.type === 'circle') {
        const objLeft = obj.left || 0;
        const objTop = obj.top || 0;
        const radius = (obj as fabric.Circle).radius || 0;
        const distance = Math.sqrt(Math.pow(x - objLeft, 2) + Math.pow(y - objTop, 2));

        if (distance <= radius) {
          this.deleteButtonRefs.forEach((refs, annotation) => {
            if (refs.btn === obj) {
              this.ngZone.run(() => this.deleteAnnotation(annotation));
            }
          });
          return;
        }
      }
    }

    let clickedObject: fabric.Object | null = null;

    for (let i = objects.length - 1; i >= 0; i--) {
      const obj = objects[i];
      if (obj.excludeFromExport) continue;

      const objLeft = obj.left || 0;
      const objTop = obj.top || 0;
      const objWidth = (obj.width || 0) * (obj.scaleX || 1);
      const objHeight = (obj.height || 0) * (obj.scaleY || 1);

      if (x >= objLeft && x <= objLeft + objWidth && y >= objTop && y <= objTop + objHeight) {
        clickedObject = obj;
        break;
      }
    }

    if (clickedObject) {
      canvas.setActiveObject(clickedObject);
      canvas.renderAll();
      this.ngZone.run(() => {
        this.removeDeleteButtons();
        this.addDeleteButton(clickedObject!);
      });
    } else {
      canvas.discardActiveObject();
      canvas.renderAll();
      this.ngZone.run(() => this.removeDeleteButtons());
    }
  }

  // ============= FABRIC EVENTS =============

  private onFabricSelection(e: fabric.IEvent) {
    if (this.activeTool === 'select' && e.selected && e.selected.length > 0) {
      const selectedObj = e.selected[0];
      if (!selectedObj.excludeFromExport) {
        this.ngZone.run(() => {
          this.removeDeleteButtons();
          this.addDeleteButton(selectedObj);
        });
      }
    }
  }

  private onFabricSelectionCleared() {
    this.ngZone.run(() => this.removeDeleteButtons());
  }

  private onObjectMoving(e: fabric.IEvent) {
    if (e.target && !e.target.excludeFromExport) {
      this.updateDeleteButtonPosition(e.target);
    }
  }

  // ============= DELETE BUTTON MANAGEMENT =============

  private addDeleteButton(obj: fabric.Object) {
    if (this.deleteButtonRefs.has(obj)) return;

    const deleteBtn = new fabric.Circle({
      left: (obj.left || 0) + (obj.width || 0) * (obj.scaleX || 1) - 10,
      top: (obj.top || 0) - 10,
      radius: 10,
      fill: '#ff4444',
      stroke: '#ffffff',
      strokeWidth: 2,
      selectable: false,
      evented: true,
      hoverCursor: 'pointer',
      excludeFromExport: true,
      hasControls: false,
      hasBorders: false
    });

    const deleteText = new fabric.Text('×', {
      left: (obj.left || 0) + (obj.width || 0) * (obj.scaleX || 1) - 10,
      top: (obj.top || 0) - 10,
      fontSize: 14,
      fill: 'white',
      fontWeight: 'bold',
      originX: 'center',
      originY: 'center',
      selectable: false,
      evented: false,
      excludeFromExport: true,
      hasControls: false,
      hasBorders: false
    });

    deleteBtn.on('mousedown', (e: fabric.IEvent) => {
      if (e.e) {
        e.e.preventDefault();
        e.e.stopPropagation();
      }
      this.ngZone.run(() => this.deleteAnnotation(obj));
    });

    this.deleteButtonRefs.set(obj, { btn: deleteBtn, text: deleteText });
    this.annotationCanvas.addObject(deleteBtn);
    this.annotationCanvas.addObject(deleteText);
    this.annotationCanvas.render();
  }

  private removeDeleteButtons() {
    this.deleteButtonRefs.forEach(({ btn, text }) => {
      this.annotationCanvas.removeObject(btn);
      this.annotationCanvas.removeObject(text);
    });
    this.deleteButtonRefs.clear();
    this.annotationCanvas.render();
  }

  private updateDeleteButtonPosition(obj: fabric.Object) {
    const refs = this.deleteButtonRefs.get(obj);
    if (!refs) return;

    const { btn, text } = refs;
    const left = (obj.left || 0) + (obj.width || 0) * (obj.scaleX || 1) - 10;
    const top = (obj.top || 0) - 10;

    btn.set({ left, top });
    text.set({ left, top });
    this.annotationCanvas.render();
  }

  private deleteAnnotation(obj: fabric.Object) {
    this.removeDeleteButtons();
    this.annotationCanvas.removeObject(obj);
    this.annotationStorage.deleteAnnotation(obj, this.currentSlice);
    this.annotationCanvas.discardActiveObject();
  }

  // ============= SLICE MANAGEMENT =============

  loadAnnotationsForSlice(sliceIndex: number) {
    if (!this.isInitialized) return;

    this.removeDeleteButtons();
    this.annotationCanvas.clearCanvas();

    const sliceAnnotations = this.annotationStorage.getAnnotationsForSlice(sliceIndex);

    sliceAnnotations.forEach(annotation => {
      annotation.set({
        selectable: true,
        evented: true,
        hasControls: true,
        hasBorders: true,
        lockRotation: true
      });
      this.annotationCanvas.addObject(annotation);
    });

    this.updateToolMode();
  }

  updateAnnotationPositions() {
    if (!this.isInitialized || !this.dicomElement) return;

    const viewerContainer = this.dicomElement.closest('.viewer-container');
    if (!viewerContainer) return;

    this.annotationStorage.updateAnnotationPositions(
      this.currentSlice,
      this.dicomElement,
      viewerContainer
    );

    if (this.activeTool === 'select') {
      const activeObj = this.annotationCanvas.getActiveObject();
      if (activeObj) {
        this.updateDeleteButtonPosition(activeObj);
      }
    }

    this.annotationCanvas.render();
  }

  syncCanvasSize() {
    if (!this.isInitialized || !this.dicomElement || !this.fabricCanvasElement) return;

    const viewerContainer = this.dicomElement.closest('.viewer-container') as HTMLElement;
    if (!viewerContainer) return;

    const containerRect = viewerContainer.getBoundingClientRect();

    if (this.fabricCanvasElement) {
      const fabricCanvas = this.annotationCanvas.getCanvas();
      if (fabricCanvas) {
        this.fabricCanvasElement.style.width = '100%';
        this.fabricCanvasElement.style.height = '100%';
        this.fabricCanvasElement.style.position = 'absolute';
        this.fabricCanvasElement.style.top = '0';
        this.fabricCanvasElement.style.left = '0';

        fabricCanvas.setDimensions({
          width: containerRect.width,
          height: containerRect.height
        });
      }
    }
  }

  // ============= OTHER ACTIONS =============

  clearAllAnnotations() {
    if (confirm('Are you sure you want to clear all annotations?')) {
      this.annotationStorage.clearAllAnnotations();
      this.annotationCanvas.clearCanvas();
      this.removeDeleteButtons();
      this.clearAllTriggered.emit();
    }
  }

  // ============= GETTERS =============

  get annotations(): Map<number, fabric.Object[]> {
    return this.annotationStorage.getAllAnnotations();
  }

  get isDrawingRect(): boolean {
    return this.annotationDrawing.getDrawingState().isDrawing;
  }

  @HostListener('document:keydown', ['$event'])
  onKeyboardShortcut(event: KeyboardEvent) {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

    switch (event.key.toLowerCase()) {
      case 'a':
        event.preventDefault();
        this.selectTool('annotation');
        break;
      case 's':
        event.preventDefault();
        this.selectTool('select');
        break;
      case 'delete':
      case 'backspace':
        if (this.activeTool === 'select') {
          event.preventDefault();
          const activeObj = this.annotationCanvas.getActiveObject();
          if (activeObj && !activeObj.excludeFromExport) {
            this.deleteAnnotation(activeObj);
          }
        }
        break;
      case 'escape':
        event.preventDefault();
        this.removeDeleteButtons();
        this.annotationCanvas.discardActiveObject();
        break;
    }
  }

  private cleanup() {
    if (this.fabricCanvasElement) {
      this.fabricCanvasElement.removeEventListener('mousedown', this.boundCanvasMouseDown);
      this.fabricCanvasElement.removeEventListener('mousemove', this.boundCanvasMouseMove);
      this.fabricCanvasElement.removeEventListener('mouseup', this.boundCanvasMouseUp);
      this.fabricCanvasElement.removeEventListener('mouseleave', this.boundCanvasMouseUp);
    }

    this.removeDeleteButtons();
    this.annotationCanvas.dispose();
    this.isInitialized = false;
  }

  getFabricCanvas(): fabric.Canvas | null {
    return this.annotationCanvas.getCanvas();
  }

  getActiveObject(): fabric.Object | null {
    const canvas = this.annotationCanvas.getCanvas();
    return canvas ? canvas.getActiveObject() : null;
  }

  getAllObjects(): fabric.Object[] {
    const canvas = this.annotationCanvas.getCanvas();
    return canvas ? canvas.getObjects().filter(obj => !obj.excludeFromExport) : [];
  }
}