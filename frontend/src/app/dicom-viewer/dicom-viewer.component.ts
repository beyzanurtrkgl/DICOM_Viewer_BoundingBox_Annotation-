//dicom-viewer component
import { Component, OnDestroy, ViewChild, AfterViewInit, HostListener } from '@angular/core';
import { NavigationToolbarComponent } from './navigation-toolbar/navigation-toolbar.component';
import { AnnotationToolbarComponent } from './annotation-toolbar/annotation-toolbar.component';
import { ViewerComponent } from './viewer/viewer.component';

export type Tool = 'pan' | 'zoom' | 'windowing' | 'annotation' | 'select';

export interface AnnotationStyle {
  lineType: 'solid' | 'dashed';
  color: string;
  width: number;
}

export interface BoundingBoxAnnotation {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sliceIndex: number;
  style: AnnotationStyle;
  createdAt: Date;
}

@Component({
  selector: 'app-dicom-viewer',
  templateUrl: './dicom-viewer.component.html',
  styleUrls: ['./dicom-viewer.component.scss']
})
export class DicomViewerComponent implements OnDestroy, AfterViewInit {
  // ViewChild referanslarıI
  @ViewChild('navigationToolbar') navigationToolbar!: NavigationToolbarComponent;
  @ViewChild('annotationToolbar') annotationToolbar!: AnnotationToolbarComponent;
  @ViewChild('viewerComponent') viewerComponent!: ViewerComponent;

  // DICOM Images
  imageIds: string[] = [];
  loadedFiles: File[] = [];
  loading = false;
  currentSlice = 0;
  totalSlices = 0;

  // Tools & Annotations
  activeTool: Tool = 'pan';
  annotationStyle: AnnotationStyle = {
    lineType: 'solid',
    color: '#ff6b6b',
    width: 2
  };
  annotations: BoundingBoxAnnotation[] = [];
  selectedAnnotationId: string | null = null;


  showFileUpload = false;

  // DICOM File Management
  async onFolderSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = input.files;

    if (!files || files.length === 0) {
      return;
    }

    this.loading = true;
    this.loadedFiles = [];
    this.imageIds = [];

    try {
      const dicomFiles = Array.from(files).filter(file =>
        file.name.toLowerCase().endsWith('.dcm')
      );

      if (dicomFiles.length === 0) {
        alert('Seçilen klasörde DICOM dosyası bulunamadı!');
        this.loading = false;
        return;
      }

      dicomFiles.sort((a, b) => a.name.localeCompare(b.name));
      this.loadedFiles = dicomFiles;

      for (const file of dicomFiles) {
        const fileUrl = URL.createObjectURL(file);
        this.imageIds.push(`wadouri:${fileUrl}`);
      }

      this.totalSlices = this.imageIds.length;
      this.currentSlice = 0;
      this.loading = false;
    } catch (error) {
      console.error('Folder yüklenirken hata:', error);
      this.loading = false;
      alert('Dosyalar yüklenirken hata oluştu: ' + error);
    }
  }

  // Viewer Events
  onImageLoaded(event: any) {
    console.log('Image loaded:', event);
  }

  onError(error: any) {
    console.error('DICOM viewer error:', error);
    alert('DICOM viewer error: ' + error);
  }

  // Navigation Methods
  prevSlice() {
    if (this.currentSlice > 0) {
      this.currentSlice--;
    }
  }

  nextSlice() {
    if (this.currentSlice < this.totalSlices - 1) {
      this.currentSlice++;
    }
  }

  goToSlice(index: number) {
    if (index >= 0 && index < this.totalSlices) {
      this.currentSlice = index;
    }
  }

  // Navigation Toolbar Events
  onNavigationToolChanged(tool: 'pan' | 'zoom' | 'windowing') {
    console.log('Navigation tool changed to:', tool);
    this.activeTool = tool;
  }

  onResetViewTriggered() {
    console.log('Reset view triggered');
  }

  ngAfterViewInit() {
    console.log('DicomViewer AfterViewInit');
  }

  // ============= VIEWER EVENTS =============

  onDicomElementReady(element: HTMLElement) {
    console.log('DICOM element ready');

    if (this.navigationToolbar) {
      this.navigationToolbar.setDicomElement(element);
    }

    if (this.annotationToolbar) {
      this.annotationToolbar.dicomElement = element;
    }
  }

  onFabricCanvasReady(canvasElement: HTMLCanvasElement) {
    console.log('Fabric canvas ready');

    canvasElement.style.position = 'absolute';
    canvasElement.style.top = '0';
    canvasElement.style.left = '0';
    canvasElement.style.width = '100%';
    canvasElement.style.height = '100%';
    canvasElement.style.zIndex = '15';
    canvasElement.style.pointerEvents = 'none';

    if (this.annotationToolbar) {
      this.annotationToolbar.fabricCanvasElement = canvasElement;
      this.annotationToolbar.initializeAnnotationSystem();

      setTimeout(() => {
        this.annotationToolbar.updateToolMode();
      }, 100);
    }
  }

  onImageRendered() {
    if (this.annotationToolbar) {
      this.annotationToolbar.syncCanvasSize();
      this.annotationToolbar.updateAnnotationPositions();
    }
  }

  onSliceChanged(newSlice: number) {
    const oldSlice = this.currentSlice;
    this.currentSlice = newSlice;

    if (this.annotationToolbar) {
      this.annotationToolbar.currentSlice = newSlice;
      this.annotationToolbar.loadAnnotationsForSlice(newSlice);
    }

    console.log('Slice changed from', oldSlice, 'to', newSlice);
  }

  // Annotation Toolbar Events
  onAnnotationToolChanged(tool: 'annotation' | 'select') {
    console.log('Annotation tool changed to:', tool);
    this.activeTool = tool;
  }

  onStyleChanged(styleUpdate: Partial<AnnotationStyle>) {
    console.log('Style changed:', styleUpdate);
    this.annotationStyle = { ...this.annotationStyle, ...styleUpdate };
  }

  onAutoDetectionTriggered() {
    console.log('Auto detection triggered');
  }

  onClearAllTriggered() {
    console.log('Clear all annotations triggered');
    this.annotations = [];
    this.selectedAnnotationId = null;
  }

  onToolChanged(tool: Tool) {
    console.log('Tool changed to:', tool);
    this.activeTool = tool;
  }


  get currentNavigationTool(): 'pan' | 'zoom' | 'windowing' {
    if (this.activeTool === 'pan' || this.activeTool === 'zoom' || this.activeTool === 'windowing') {
      return this.activeTool;
    }
    return 'pan';
  }

  get currentAnnotationTool(): 'annotation' | 'select' {
    if (this.activeTool === 'annotation' || this.activeTool === 'select') {
      return this.activeTool;
    }
    return 'annotation';
  }

  // Annotation Events
  onAnnotationCreated(annotation: any) {
    console.log('Annotation created:', annotation);
    const boundingBoxAnnotation: BoundingBoxAnnotation = {
      id: annotation.id,
      x: annotation.x,
      y: annotation.y,
      width: annotation.width,
      height: annotation.height,
      sliceIndex: annotation.sliceIndex,
      style: annotation.style,
      createdAt: annotation.createdAt
    };
    this.annotations.push(boundingBoxAnnotation);
  }

  onAnnotationSelected(annotationId: string) {
    console.log('Annotation selected:', annotationId);
    this.selectedAnnotationId = annotationId;
  }


  onAnnotationSelectedFromViewport(annotationId: string) {
    this.onAnnotationSelected(annotationId);
  }

  onAnnotationUpdated(annotation: BoundingBoxAnnotation) {
    console.log('Annotation updated:', annotation);
    const index = this.annotations.findIndex(a => a.id === annotation.id);
    if (index >= 0) {
      this.annotations[index] = annotation;
    }
  }

  onAnnotationDeleted(annotationId: string) {
    console.log('Annotation deleted:', annotationId);
    this.annotations = this.annotations.filter(a => a.id !== annotationId);
    if (this.selectedAnnotationId === annotationId) {
      this.selectedAnnotationId = null;
    }
  }

  // File Upload Events
  onFilesUploaded(files: File[]) {
    console.log('Files uploaded:', files);
    this.showFileUpload = false;
  }

  onUploadError(error: any) {
    console.error('Upload error:', error);
    alert('File upload error: ' + error);
  }

  // Keyboard Navigation
  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        this.prevSlice();
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.nextSlice();
        break;
      case 'Home':
        event.preventDefault();
        this.goToSlice(0);
        break;
      case 'End':
        event.preventDefault();
        this.goToSlice(this.totalSlices - 1);
        break;
    }
  }

  ngOnDestroy() {
    this.imageIds.forEach(imageId => {
      if (imageId.startsWith('wadouri:blob:')) {
        const blobUrl = imageId.replace('wadouri:', '');
        URL.revokeObjectURL(blobUrl);
      }
    });
  }
}