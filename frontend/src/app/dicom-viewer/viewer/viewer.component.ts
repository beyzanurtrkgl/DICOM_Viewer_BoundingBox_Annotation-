//viewer component
import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  HostListener
} from '@angular/core';
import * as cornerstone from 'cornerstone-core';
import * as cornerstoneWADOImageLoader from 'cornerstone-wado-image-loader';
import * as dicomParser from 'dicom-parser';

cornerstoneWADOImageLoader.external.cornerstone = cornerstone;
cornerstoneWADOImageLoader.external.dicomParser = dicomParser;

@Component({
  selector: 'app-viewer',
  templateUrl: './viewer.component.html',
  styleUrls: ['./viewer.component.scss']
})
export class ViewerComponent implements OnInit, AfterViewInit, OnDestroy, OnChanges {
  @ViewChild('dicomCanvas', { static: false }) dicomCanvas!: ElementRef<HTMLDivElement>;
  @ViewChild('fabricCanvas', { static: false }) fabricCanvasRef!: ElementRef<HTMLCanvasElement>;

  @Input() imageIds: string[] = [];
  @Input() loadedFiles: File[] = [];
  @Input() loading = false;
  @Input() currentSlice = 0;
  @Input() totalSlices = 0;
  @Input() activeTool: 'pan' | 'zoom' | 'windowing' | 'annotation' | 'select' = 'pan';

  @Output() imageLoaded = new EventEmitter<any>();
  @Output() error = new EventEmitter<any>();
  @Output() dicomElementReady = new EventEmitter<HTMLElement>();
  @Output() fabricCanvasReady = new EventEmitter<HTMLCanvasElement>();
  @Output() sliceChanged = new EventEmitter<number>();
  @Output() imageRendered = new EventEmitter<void>();

  private isCanvasEnabled = false;
  private _imageIds: string[] = [];

  constructor() { }

  ngOnInit() {

  }

  ngAfterViewInit() {
    setTimeout(() => this.initializeViewer(), 150);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['imageIds']?.currentValue) {
      this._imageIds = changes['imageIds'].currentValue;
      this.totalSlices = this._imageIds.length;
      this.currentSlice = 0;
      setTimeout(() => this.initializeViewer(), 100);
    }

    if (changes['currentSlice']?.currentValue !== undefined) {
      this.loadImage();
    }
  }

  // ============= INITIALIZATION =============

  private async initializeViewer() {
    if (!this._imageIds.length || !this.dicomCanvas?.nativeElement) {
      console.log('Viewer initialization failed - missing requirements');
      return;
    }

    try {
      console.log('Starting DICOM viewer initialization...');
      await this.initializeDicomCanvas();
      this.initializeFabricCanvas();
      await this.loadImage();
      console.log('DICOM viewer initialized successfully');
    } catch (error) {
      console.error('DICOM viewer initialization error:', error);
      this.error.emit(`Error: ${error}`);
    }
  }

  private async initializeDicomCanvas() {
    const element = this.dicomCanvas.nativeElement;

    if (!this.isCanvasEnabled) {
      cornerstone.enable(element);
      this.isCanvasEnabled = true;

      element.style.minHeight = '400px';
      element.style.minWidth = '400px';
      element.style.backgroundColor = '#000';
      element.style.display = 'block';


      element.addEventListener(cornerstone.EVENTS.IMAGE_RENDERED, this.onImageRendered);


      this.dicomElementReady.emit(element);
    }
  }

  private initializeFabricCanvas() {
    if (!this.fabricCanvasRef?.nativeElement) {
      console.log('Fabric canvas element not found');
      return;
    }


    this.fabricCanvasReady.emit(this.fabricCanvasRef.nativeElement);
    console.log('Fabric canvas element emitted to annotation toolbar');
  }

  // ============= IMAGE LOADING =============

  async loadImage() {
    if (!this._imageIds.length || !this.isCanvasEnabled) {
      console.warn('Cannot load image - requirements not met');
      return;
    }

    const element = this.dicomCanvas.nativeElement;
    const imageId = this._imageIds[this.currentSlice];

    try {
      const image = await cornerstone.loadImage(imageId);
      cornerstone.displayImage(element, image);
      cornerstone.fitToWindow(element);
      cornerstone.resize(element, true);

      const viewport = cornerstone.getViewport(element);

      // window/level değerlerini ayarla
      if (image.windowWidth && image.windowCenter) {
        viewport.voi.windowWidth = Array.isArray(image.windowWidth)
          ? image.windowWidth[0]
          : image.windowWidth;
        viewport.voi.windowCenter = Array.isArray(image.windowCenter)
          ? image.windowCenter[0]
          : image.windowCenter;
      } else {
        const minPixelValue = image.minPixelValue || 0;
        const maxPixelValue = image.maxPixelValue || 4096;
        viewport.voi.windowWidth = maxPixelValue - minPixelValue;
        viewport.voi.windowCenter = (maxPixelValue + minPixelValue) / 2;
      }

      cornerstone.setViewport(element, viewport);
      cornerstone.updateImage(element);

      this.imageLoaded.emit({
        index: this.currentSlice,
        total: this._imageIds.length,
        fileName: this.getCurrentFileName()
      });

    } catch (error) {
      console.error('Image loading failed:', error);
      this.error.emit(`Image load error: ${error}`);
    }
  }

  // ============= EVENT HANDLERS =============

  private onImageRendered = () => {

    this.imageRendered.emit();
  }

  // Navigation methods 
  prevSlice() {
    if (this.currentSlice > 0) {
      this.sliceChanged.emit(this.currentSlice - 1);
    }
  }

  nextSlice() {
    if (this.currentSlice < this.totalSlices - 1) {
      this.sliceChanged.emit(this.currentSlice + 1);
    }
  }

  // ============= UTILITIES =============

  getCurrentFileName(): string {
    if (this.loadedFiles.length > 0 && this.currentSlice < this.loadedFiles.length) {
      return this.loadedFiles[this.currentSlice].name;
    }
    return `Image ${this.currentSlice + 1}`;
  }

  // ============= HOST LISTENERS =============

  @HostListener('window:resize', ['$event'])
  onWindowResize() {
    if (this.isCanvasEnabled && this.dicomCanvas?.nativeElement) {
      setTimeout(() => {
        cornerstone.resize(this.dicomCanvas.nativeElement);

        this.imageRendered.emit();
      }, 100);
    }
  }

  // ============= CLEANUP =============

  ngOnDestroy() {
    if (this.dicomCanvas?.nativeElement && this.isCanvasEnabled) {
      const element = this.dicomCanvas.nativeElement;
      element.removeEventListener(cornerstone.EVENTS.IMAGE_RENDERED, this.onImageRendered);
      cornerstone.disable(element);
    }
  }
}