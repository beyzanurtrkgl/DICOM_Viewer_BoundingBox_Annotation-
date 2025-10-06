//service/coordinate.service
import { Injectable } from '@angular/core';
import * as cornerstone from 'cornerstone-core';

@Injectable({
  providedIn: 'root'
})
export class CoordinateService {

  /*Image koordinatlarını canvas koordinatlarına dönüştürür*/
  imageToCanvasCoords(
    imageX: number,
    imageY: number,
    element: HTMLElement,
    viewerContainer: Element
  ): { x: number, y: number } {
    try {
      const enabledElement = cornerstone.getEnabledElement(element);
      const viewport = enabledElement.viewport;
      const canvas = enabledElement.canvas;

      if (!viewport || !canvas) {
        console.error('Viewport or canvas not found');
        return { x: imageX, y: imageY };
      }


      const canvasPoint = cornerstone.pixelToCanvas(element, { x: imageX, y: imageY });

      console.log('Image to Canvas:', {
        imageX,
        imageY,
        canvasX: canvasPoint.x,
        canvasY: canvasPoint.y,
        scale: viewport.scale,
        translation: viewport.translation
      });

      return { x: canvasPoint.x, y: canvasPoint.y };
    } catch (error) {
      console.error('Error converting image to canvas coords:', error);
      return { x: imageX, y: imageY };
    }
  }

  /* Canvas koordinatlarını image koordinatlarına dönüştürür*/
  canvasToImageCoords(
    canvasX: number,
    canvasY: number,
    element: HTMLElement,
    viewerContainer: Element
  ): { x: number, y: number } {
    try {
      const enabledElement = cornerstone.getEnabledElement(element);
      const viewport = enabledElement.viewport;
      const canvas = enabledElement.canvas;

      if (!viewport || !canvas) {
        console.error('Viewport or canvas not found');
        return { x: canvasX, y: canvasY };
      }


      const imagePoint = cornerstone.canvasToPixel(element, { x: canvasX, y: canvasY });

      console.log('Canvas to Image:', {
        canvasX,
        canvasY,
        imageX: imagePoint.x,
        imageY: imagePoint.y,
        scale: viewport.scale,
        translation: viewport.translation
      });

      return { x: imagePoint.x, y: imagePoint.y };
    } catch (error) {
      console.error('Error converting canvas to image coords:', error);
      return { x: canvasX, y: canvasY };
    }
  }

  /*Mouse event'inden fabric canvas koordinatlarını alır*/
  getMouseCoords(event: MouseEvent, fabricCanvas: HTMLCanvasElement): { x: number, y: number } {
    const fabricRect = fabricCanvas.getBoundingClientRect();
    return {
      x: event.clientX - fabricRect.left,
      y: event.clientY - fabricRect.top
    };
  }
}