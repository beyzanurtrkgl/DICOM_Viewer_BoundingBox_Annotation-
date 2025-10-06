// navigation/navigation.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable()
export class NavigationService {
  private currentIndexSubject = new BehaviorSubject<number>(0);
  private totalImagesSubject = new BehaviorSubject<number>(0);

  currentIndex$: Observable<number> = this.currentIndexSubject.asObservable();
  totalImages$: Observable<number> = this.totalImagesSubject.asObservable();

  get currentIndex(): number {
    return this.currentIndexSubject.value;
  }

  get totalImages(): number {
    return this.totalImagesSubject.value;
  }

  setTotalImages(total: number): void {
    this.totalImagesSubject.next(total);
  }

  setCurrentIndex(index: number): void {
    if (index >= 0 && index < this.totalImages) {
      this.currentIndexSubject.next(index);
    }
  }

  nextSlice(): boolean {
    if (this.currentIndex < this.totalImages - 1) {
      this.setCurrentIndex(this.currentIndex + 1);
      return true;
    }
    return false;
  }

  prevSlice(): boolean {
    if (this.currentIndex > 0) {
      this.setCurrentIndex(this.currentIndex - 1);
      return true;
    }
    return false;
  }

  goToSlice(index: number): boolean {
    if (index >= 0 && index < this.totalImages) {
      this.setCurrentIndex(index);
      return true;
    }
    return false;
  }

  reset(): void {
    this.currentIndexSubject.next(0);
    this.totalImagesSubject.next(0);
  }
}