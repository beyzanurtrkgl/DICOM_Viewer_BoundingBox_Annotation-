//navigation-toolbar component
import { Component, EventEmitter, Input, Output, HostListener, OnInit, OnDestroy } from '@angular/core';
import { NavigationService } from './navigation/navigation.service';
import { NavigationToolsService, CTPreset } from './navigation/navigation-tools.service';

export type NavigationTool = 'pan' | 'zoom' | 'windowing';

@Component({
  selector: 'app-navigation-toolbar',
  templateUrl: './navigation-toolbar.component.html',
  styleUrls: ['./navigation-toolbar.component.scss'],
  providers: [NavigationService, NavigationToolsService]
})
export class NavigationToolbarComponent implements OnInit, OnDestroy {
  @Input() selectedTool: NavigationTool = 'pan';
  @Input() activeTool: string = 'pan';
  @Input() dicomElement: HTMLElement | null = null;
  @Output() toolChanged = new EventEmitter<NavigationTool>();
  @Output() resetViewTriggered = new EventEmitter<void>();

  // Mouse interaction state
  private isDragging = false;
  private lastMousePos = { x: 0, y: 0 };

  // Event handlers
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundWheel: (e: WheelEvent) => void;

  constructor(
    private navigationService: NavigationService,
    private navigationTools: NavigationToolsService
  ) {
    this.boundMouseDown = this.onMouseDown.bind(this);
    this.boundMouseMove = this.onMouseMove.bind(this);
    this.boundMouseUp = this.onMouseUp.bind(this);
    this.boundWheel = this.onWheel.bind(this);
  }

  ngOnInit() {

  }

  ngOnDestroy() {
    this.removeEventListeners();
  }

  selectTool(tool: NavigationTool) {
    this.selectedTool = tool;
    this.toolChanged.emit(tool);
  }

  resetView() {
    if (this.dicomElement) {
      this.navigationTools.resetWindowing(this.dicomElement);
    }
    this.resetViewTriggered.emit();
  }

  // DICOM element'i ayarla ve event listener'ları ekle
  setDicomElement(element: HTMLElement | null) {
    this.removeEventListeners();
    this.dicomElement = element;
    this.addEventListeners();
  }

  private addEventListeners() {
    if (!this.dicomElement) return;

    this.dicomElement.addEventListener('mousedown', this.boundMouseDown);
    this.dicomElement.addEventListener('mousemove', this.boundMouseMove);
    this.dicomElement.addEventListener('mouseup', this.boundMouseUp);
    this.dicomElement.addEventListener('wheel', this.boundWheel, { passive: false });
  }

  private removeEventListeners() {
    if (!this.dicomElement) return;

    this.dicomElement.removeEventListener('mousedown', this.boundMouseDown);
    this.dicomElement.removeEventListener('mousemove', this.boundMouseMove);
    this.dicomElement.removeEventListener('mouseup', this.boundMouseUp);
    this.dicomElement.removeEventListener('wheel', this.boundWheel);
  }

  // Mouse event handlers
  private onMouseDown(event: MouseEvent) {
    if (event.button !== 0) return;

    if (this.activeTool !== 'pan' && this.activeTool !== 'zoom' && this.activeTool !== 'windowing') {
      return;
    }

    this.isDragging = true;
    this.lastMousePos = { x: event.clientX, y: event.clientY };
    event.preventDefault();
  }

  private onMouseMove(event: MouseEvent) {
    if (!this.isDragging || !this.dicomElement) return;

    const deltaX = event.clientX - this.lastMousePos.x;
    const deltaY = event.clientY - this.lastMousePos.y;

    switch (this.activeTool) {
      case 'pan':
        this.navigationTools.handlePan(this.dicomElement, deltaX, deltaY);
        break;
      case 'zoom':
        this.navigationTools.handleZoom(this.dicomElement, deltaY);
        break;
      case 'windowing':
        this.navigationTools.handleWindowing(this.dicomElement, deltaX, deltaY);
        break;
    }

    this.lastMousePos = { x: event.clientX, y: event.clientY };
    event.preventDefault();
  }

  private onMouseUp(event: MouseEvent) {
    this.isDragging = false;
  }

  private onWheel(event: WheelEvent) {
    if (!this.dicomElement) return;

    event.preventDefault();
    this.navigationTools.handleWheelZoom(this.dicomElement, event.deltaY);
  }

  // CT Presets
  applyPreset(preset: CTPreset) {
    if (!this.dicomElement) return;
    this.navigationTools.applyPreset(this.dicomElement, preset);
  }

  @HostListener('document:keydown', ['$event'])
  onKeyboardShortcut(event: KeyboardEvent) {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

    switch (event.key.toLowerCase()) {
      case 'p':
        event.preventDefault();
        this.selectTool('pan');
        break;
      case 'z':
        event.preventDefault();
        this.selectTool('zoom');
        break;
      case 'w':
        event.preventDefault();
        this.selectTool('windowing');
        break;
      case 'r':
        event.preventDefault();
        this.resetView();
        break;
      case 'escape':
        event.preventDefault();
        this.selectTool('pan');
        break;
      // CT Presets
      case '1':
        event.preventDefault();
        this.applyPreset('lung');
        break;
      case '2':
        event.preventDefault();
        this.applyPreset('mediastinum');
        break;
      case '3':
        event.preventDefault();
        this.applyPreset('bone');
        break;
      case '4':
        event.preventDefault();
        this.applyPreset('brain');
        break;
      case '5':
        event.preventDefault();
        this.applyPreset('abdomen');
        break;
      case '6':
        event.preventDefault();
        this.applyPreset('liver');
        break;
    }
  }
}