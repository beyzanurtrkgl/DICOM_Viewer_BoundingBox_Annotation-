//ai-detection.component.ts
import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { fabric } from 'fabric';
import { AnnotationStyle } from '../annotation/annotation-drawing.service';

@Component({
  selector: 'app-ai-detection',
  templateUrl: './ai-detection.component.html',
  styleUrls: ['./ai-detection.component.scss']
})
export class AIDetectionComponent implements OnInit {
  @Input() dicomElement: HTMLElement | null = null;
  @Input() currentStyle: AnnotationStyle = {
    lineType: 'solid',
    color: '#ff6b6b',
    width: 2
  };
  @Input() currentSlice: number = 0;

  @Output() detectionsFound = new EventEmitter<fabric.Rect[]>();
  @Output() detectionStarted = new EventEmitter<void>();
  @Output() detectionCompleted = new EventEmitter<any>();
  @Output() detectionFailed = new EventEmitter<any>();

  // State
  isDetecting = false;
  modelReady = false;
  confidenceThreshold = 0.5;
  showSettings = false;
  lastDetectionCount = 0;

  private apiUrl = 'http://localhost:5000/api/detect';

  constructor(private http: HttpClient) { }

  ngOnInit() {
    this.checkModelHealth();
  }

  async checkModelHealth() {
    try {
      const response = await this.http.get<any>(`${this.apiUrl}/health`).toPromise();
      this.modelReady = response.status === 'ready';
      console.log('Model durumu:', this.modelReady ? 'Hazır ✓' : 'Yükleniyor...');
    } catch (error) {
      console.error('Backend bağlantı hatası:', error);
      this.modelReady = false;
    }
  }

  async runDetection() {
    if (this.isDetecting || !this.modelReady || !this.dicomElement) {
      return;
    }

    try {
      this.isDetecting = true;
      this.detectionStarted.emit();
      console.log('🤖 AI Detection başlatıldı...');

      // DICOM canvas'ı al
      const dicomCanvas = this.dicomElement.querySelector('canvas') as HTMLCanvasElement;
      if (!dicomCanvas) {
        throw new Error('DICOM canvas bulunamadı');
      }


      const imageData = dicomCanvas.toDataURL('image/png');


      const response = await this.http.post<any>(this.apiUrl, {
        image: imageData,
        confidence_threshold: this.confidenceThreshold,
        slice_index: this.currentSlice
      }).toPromise();

      if (!response.success) {
        throw new Error(response.error || 'Detection başarısız');
      }

      console.log(`✓ ${response.count} detection bulundu`);
      this.lastDetectionCount = response.count;


      const annotations = this.createAnnotations(response.detections);


      this.detectionsFound.emit(annotations);
      this.detectionCompleted.emit({
        count: annotations.length,
        detections: response.detections
      });

    } catch (error: any) {
      console.error('❌ AI detection hatası:', error);
      this.detectionFailed.emit(error.message || error);
      alert('AI detection hatası: ' + (error.message || error));
    } finally {
      this.isDetecting = false;
    }
  }

  private createAnnotations(detections: any[]): fabric.Rect[] {
    return detections.map(det => {
      const rect = new fabric.Rect({
        left: det.x,
        top: det.y,
        width: det.width,
        height: det.height,
        fill: this.currentStyle.color + '33',
        stroke: this.currentStyle.color,
        strokeWidth: this.currentStyle.width,
        strokeDashArray: this.currentStyle.lineType === 'dashed' ? [5, 5] : undefined,
        selectable: true,
        evented: true,
        hasControls: true,
        hasBorders: true,
        lockRotation: true
      });

      (rect as any).aiMetadata = {
        confidence: det.confidence,
        label: det.label,
        isAIGenerated: true,
        sliceIndex: this.currentSlice
      };

      return rect;
    });
  }

  updateThreshold(value: number) {
    this.confidenceThreshold = value;
  }

  toggleSettings() {
    this.showSettings = !this.showSettings;
  }
}