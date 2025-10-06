//export-roi component
import { Component, Input } from '@angular/core';
import { fabric } from 'fabric';
import { ExportROIService, ExportOptions } from '../services/export-roi.service';

@Component({
  selector: 'app-export-roi',
  templateUrl: './export-roi.component.html',
  styleUrls: ['./export-roi.component.scss'],
  providers: [ExportROIService]
})
export class ExportROIComponent {
  @Input() dicomElement: HTMLElement | null = null;
  @Input() fabricCanvas: fabric.Canvas | null = null;
  @Input() selectedObject: fabric.Object | null = null;
  @Input() currentSlice: number = 0;

  // Export seçenekleri
  exportFormat: 'jpeg' | 'png' = 'jpeg';
  includeAnnotations: boolean = true;
  includeMetadata: boolean = false;

  constructor(private exportService: ExportROIService) { }


  exportSelectedROI(): void {
    if (!this.dicomElement || !this.fabricCanvas || !this.selectedObject) {
      alert('Lütfen önce bir alan seçin!');
      return;
    }

    const options: ExportOptions = {
      includeAnnotations: this.includeAnnotations,
      quality: 0.95,
      format: this.exportFormat,
      filename: `roi-slice-${this.currentSlice + 1}`
    };

    try {
      if (this.includeMetadata) {
        this.exportService.exportROIWithMetadata(
          this.dicomElement,
          this.fabricCanvas,
          this.selectedObject,
          this.currentSlice,
          options
        );
      } else {
        this.exportService.exportROI(
          this.dicomElement,
          this.fabricCanvas,
          this.selectedObject,
          options
        );
      }

      console.log('Export başarılı!');
    } catch (error) {
      console.error('Export hatası:', error);
      alert('Export sırasında hata oluştu!');
    }
  }

  exportFullViewport(): void {
    if (!this.dicomElement || !this.fabricCanvas) {
      alert('Viewport bulunamadı!');
      return;
    }

    const options: ExportOptions = {
      includeAnnotations: this.includeAnnotations,
      quality: 0.95,
      format: this.exportFormat,
      filename: `viewport-slice-${this.currentSlice + 1}`
    };

    try {

      if (this.includeMetadata) {

        const dummyObject = {
          left: 0,
          top: 0,
          width: this.fabricCanvas.getWidth(),
          height: this.fabricCanvas.getHeight(),
          scaleX: 1,
          scaleY: 1
        } as fabric.Object;

        this.exportService.exportROIWithMetadata(
          this.dicomElement,
          this.fabricCanvas,
          dummyObject,
          this.currentSlice,
          options
        );
      } else {
        this.exportService.exportFullViewport(
          this.dicomElement,
          this.fabricCanvas,
          options
        );
      }

      console.log('Full viewport export başarılı!');
    } catch (error) {
      console.error('Export hatası:', error);
      alert('Export sırasında hata oluştu!');
    }
  }


  get canExportROI(): boolean {
    return !!(this.dicomElement && this.fabricCanvas && this.selectedObject);
  }

  get canExportViewport(): boolean {
    return !!(this.dicomElement && this.fabricCanvas);
  }
}