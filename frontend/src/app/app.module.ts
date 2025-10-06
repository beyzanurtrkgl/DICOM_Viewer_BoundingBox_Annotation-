import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppComponent } from './app.component';
import { DicomViewerComponent } from './dicom-viewer/dicom-viewer.component';
import { ViewerComponent } from './dicom-viewer/viewer/viewer.component';
import { AnnotationToolbarComponent } from './dicom-viewer/annotation-toolbar/annotation-toolbar.component';
import { NavigationToolbarComponent } from './dicom-viewer/navigation-toolbar/navigation-toolbar.component';
import { ExportROIComponent } from './dicom-viewer/export-roi/export-roi.component';
import { FormsModule } from '@angular/forms';
import { AIDetectionComponent } from './dicom-viewer/annotation-toolbar/ai-detection/ai-detection.component'
import { HttpClientModule } from '@angular/common/http';

@NgModule({
  declarations: [
    AppComponent,
    DicomViewerComponent,
    ViewerComponent,
    AnnotationToolbarComponent,
    NavigationToolbarComponent,
    ExportROIComponent,
    AIDetectionComponent
  ],
  imports: [
    BrowserModule,
    FormsModule,
    HttpClientModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
