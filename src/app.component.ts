
import { Component, signal, inject, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AiService, AuntieVerdict } from './services/ai.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule],
  templateUrl: './app.component.html',
})
export class AppComponent {
  private aiService = inject(AiService);
  
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') canvasElement!: ElementRef<HTMLCanvasElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  isCameraActive = signal(false);
  isLoading = signal(false);
  verdict = signal<AuntieVerdict | null>(null);
  capturedImage = signal<string | null>(null);
  error = signal<string | null>(null);

  loadingMessages = [
    "Auntie is putting on her glasses...",
    "Scanning your lifestyle choices, wait ah...",
    "Checking my recipe book... aiyo so oily...",
    "Calculating how many rounds of the park you need...",
    "Talking to your mother about your diet..."
  ];
  currentLoadingMsg = signal(this.loadingMessages[0]);

  private loadingInterval: any;

  async startCamera() {
    this.error.set(null);
    this.verdict.set(null);
    this.capturedImage.set(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      this.isCameraActive.set(true);
      if (this.videoElement) {
        this.videoElement.nativeElement.srcObject = stream;
      }
    } catch (err) {
      this.error.set("Aiyo, cannot open camera lah. Give permission can or not?");
      console.error(err);
    }
  }

  stopCamera() {
    const stream = this.videoElement?.nativeElement?.srcObject as MediaStream;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    this.isCameraActive.set(false);
  }

  capturePhoto() {
    const video = this.videoElement.nativeElement;
    const canvas = this.canvasElement.nativeElement;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    
    const dataUrl = canvas.toDataURL('image/jpeg');
    this.capturedImage.set(dataUrl);
    this.stopCamera();
    this.analyzeImage(dataUrl);
  }

  triggerUpload() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const dataUrl = e.target.result;
        this.capturedImage.set(dataUrl);
        this.analyzeImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  }

  async analyzeImage(base64: string) {
    this.isLoading.set(true);
    this.error.set(null);
    this.verdict.set(null);
    
    let msgIndex = 0;
    this.loadingInterval = setInterval(() => {
      msgIndex = (msgIndex + 1) % this.loadingMessages.length;
      this.currentLoadingMsg.set(this.loadingMessages[msgIndex]);
    }, 2500);

    try {
      const result = await this.aiService.analyzeSnack(base64);
      this.verdict.set(result);
    } catch (err) {
      this.error.set("Walao, internet problem ah? Auntie cannot see the food properly.");
    } finally {
      this.isLoading.set(false);
      clearInterval(this.loadingInterval);
    }
  }

  reset() {
    this.verdict.set(null);
    this.capturedImage.set(null);
    this.error.set(null);
    this.isCameraActive.set(false);
  }
}
