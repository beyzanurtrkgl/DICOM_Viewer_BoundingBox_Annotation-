// navigation/navigation-tools.service.ts
import { Injectable } from '@angular/core';
import * as cornerstone from 'cornerstone-core';

export type CTPreset = 'lung' | 'mediastinum' | 'bone' | 'brain' | 'abdomen' | 'liver';

interface WindowingPreset {
  windowWidth: number;
  windowCenter: number;
}

@Injectable()
export class NavigationToolsService {
  private readonly CT_PRESETS: Record<CTPreset, WindowingPreset> = {
    lung: { windowWidth: 1500, windowCenter: -600 },
    mediastinum: { windowWidth: 350, windowCenter: 40 },
    bone: { windowWidth: 2000, windowCenter: 400 },
    brain: { windowWidth: 80, windowCenter: 40 },
    abdomen: { windowWidth: 400, windowCenter: 50 },
    liver: { windowWidth: 150, windowCenter: 30 }
  };

  /*Pan (kaydırma) işlemi*/
  handlePan(element: HTMLElement, deltaX: number, deltaY: number): void {
    try {
      const viewport = cornerstone.getViewport(element);
      viewport.translation.x += deltaX / viewport.scale;
      viewport.translation.y += deltaY / viewport.scale;
      cornerstone.setViewport(element, viewport);
    } catch (error) {
      console.error('Pan error:', error);
    }
  }

  /*Zoom işlemi*/
  handleZoom(element: HTMLElement, deltaY: number): void {
    try {
      const viewport = cornerstone.getViewport(element);
      viewport.scale *= deltaY < 0 ? 1.02 : 0.98;
      cornerstone.setViewport(element, viewport);
    } catch (error) {
      console.error('Zoom error:', error);
    }
  }

  /*Mouse wheel ile zoom*/
  handleWheelZoom(element: HTMLElement, deltaY: number): void {
    try {
      const viewport = cornerstone.getViewport(element);
      viewport.scale *= deltaY < 0 ? 1.1 : 0.9;
      cornerstone.setViewport(element, viewport);
    } catch (error) {
      console.error('Wheel zoom error:', error);
    }
  }

  /*Window/Level (windowing) işlemi*/
  handleWindowing(element: HTMLElement, deltaX: number, deltaY: number): void {
    try {
      const viewport = cornerstone.getViewport(element);

      if (!viewport.voi) {
        viewport.voi = { windowWidth: 400, windowCenter: 40 };
      }

      viewport.voi.windowWidth += deltaX;
      if (viewport.voi.windowWidth < 1) {
        viewport.voi.windowWidth = 1;
      }

      viewport.voi.windowCenter += deltaY;

      cornerstone.setViewport(element, viewport);
    } catch (error) {
      console.error('Windowing error:', error);
    }
  }

  /*Windowing'i sıfırla*/
  resetWindowing(element: HTMLElement): void {
    try {
      const enabledElement = cornerstone.getEnabledElement(element);
      const image = enabledElement.image;
      const viewport = cornerstone.getViewport(element);

      if (image.windowWidth && image.windowCenter) {
        viewport.voi.windowWidth = Array.isArray(image.windowWidth)
          ? image.windowWidth[0]
          : image.windowWidth;
        viewport.voi.windowCenter = Array.isArray(image.windowCenter)
          ? image.windowCenter[0]
          : image.windowCenter;
      } else {
        const range = (image.maxPixelValue || 4096) - (image.minPixelValue || 0);
        viewport.voi.windowWidth = range;
        viewport.voi.windowCenter = ((image.maxPixelValue || 4096) + (image.minPixelValue || 0)) / 2;
      }

      cornerstone.setViewport(element, viewport);
    } catch (error) {
      console.error('Reset windowing error:', error);
    }
  }

  /*CT preset uygula*/
  applyPreset(element: HTMLElement, preset: CTPreset): void {
    try {
      const viewport = cornerstone.getViewport(element);
      viewport.voi = this.CT_PRESETS[preset];
      cornerstone.setViewport(element, viewport);
    } catch (error) {
      console.error('Apply preset error:', error);
    }
  }

  /* Viewport'u sıfırla (fit to window)*/
  resetViewport(element: HTMLElement): void {
    try {
      cornerstone.fitToWindow(element);
      cornerstone.resize(element, true);
      this.resetWindowing(element);
    } catch (error) {
      console.error('Reset viewport error:', error);
    }
  }
}