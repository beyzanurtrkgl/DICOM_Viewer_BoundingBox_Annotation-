# Yapay Zeka Destekli DICOM Tıbbi Görüntüleme Sistemi

DICOM görüntülerini görüntülemek, manuel annotation yapmak ve yapay zeka ile otomatik nesne tespiti için geliştirilmiş profesyonel web tabanlı uygulama.

# Özellikler

- *DICOM Görüntüleme*: Cornerstone.js ile çok kesitli CT/MRI serisi görüntüleme
- *Navigasyon Araçları*: Pan, Zoom, Window/Level ayarlamaları
- *CT Preset'leri*: Hazır pencere ayarları (Akciğer, Kemik, Beyin, Mediastinum, Abdomen, Karaciğer)
- *Manuel Annotation*: İlgi alanları üzerine bounding box çizimi ve düzenleme
- *Box Stil Özelleştirme*: Box çizimi ve yapay zekâ tabanlı nesne tespiti sırasında, kutuların renk, kenar kalınlığı ve stil özelliklerinin ayarlanabilmesi.
- *Yapay Zeka Tespiti*: YOLO tabanlı otomatik nesne tespiti
- *Export Fonksiyonları*: ROI'yi JPEG/PNG olarak metadata (JSON) ile export etme
- *Klavye Kısayolları*: Hızlı iş akışı için kısayol tuşları

## Teknoloji Yığını

## Frontend
- *Angular* 16.2.0
- *Cornerstone Core* 2.6.1 - DICOM rendering motoru
- *Cornerstone WADO Image Loader* 4.13.2 - DICOM dosya yükleme
- *Fabric.js* 5.5.2 - Canvas tabanlı annotation sistemi
- *dicom-parser* 1.8.21 - DICOM metadata ayrıştırma
- *TypeScript* 5.1.3

## Backend
-Flask 3.0.0

-Ultralytics YOLO 8.1.0

-OpenCV 4.8.1.78

-Flask-CORS 4.0.0

-PyTorch 2.5.1 (CPU)

-Torchvision 0.20.1

-Torchaudio 2.5.1

-NumPy 1.26.2

-Pillow 10.1.0

## Gereksinimler

- Node.js 22.20.0
- npm 10.9.3
- Python 3.11
- Web tarayıcı 

# Kurulum

# 1. Frontend Kurulumu
## Repository'yi klonlayın
git clone https://github.com/beyzanurtrkgl/DICOM_Viewer_BoundingBox_Annotation-.git

cd DICOM_Viewer_BoundingBox_Annotation-

cd frontend

## Bağımlılıkları yükleyin (package.json'daki sürümlerle)
npm install

## VEYA spesifik sürümlerle manuel kurulum:
-npm install @angular/animations@16.2.0

-npm install @angular/common@16.2.0

-npm install @angular/compiler@16.2.0

-npm install @angular/core@16.2.0

-npm install @angular/forms@16.2.0

-npm install @angular/platform-browser@16.2.0

-npm install @angular/platform-browser-dynamic@16.2.0

-npm install @angular/router@16.2.0

-npm install cornerstone-core@2.6.1

-npm install cornerstone-wado-image-loader@4.13.2

-npm install dicom-parser@1.8.21

-npm install fabric@5.5.2

-npm install rxjs@7.8.0

-npm install tslib@2.3.0

-npm install zone.js@0.13.0

## Dev dependencies
-npm install --save-dev @angular-devkit/build-angular@16.2.16

-npm install --save-dev @angular/cli@16.2.16

-npm install --save-dev @angular/compiler-cli@16.2.0

-npm install --save-dev @types/fabric@5.3.10

-npm install --save-dev @types/node@18.19.129

-npm install --save-dev typescript@5.1.3

## Geliştirme sunucusunu başlatın
ng serve --o

# 2. Backend Kurulumu

## Backend dizinine gidin
cd backend

## Sanal ortam oluşturun
python -m venv venv

## Sanal ortamı aktifleştirin
### Windows için:
venv\Scripts\activate
### macOS/Linux için:
source venv/bin/activate

## Bağımlılıkları yükleyin (requirements.txt'deki sürümlerle)
pip install -r requirements.txt

## Flask sunucusunu başlatın
python app.py


# 3. YOLO Model Yapılandırması

Bu projede *YOLOv8 Medium (yolov8m.pt)* modeli kullanılmıştır.


## app.py dosyasının ilk çalıştırılmasında model otomatik indirilir

## app.py içinde MODEL_PATH doğru ayarlanmış:
MODEL_PATH = 'yolov8m.pt'

# Klavye Kısayolları

| Tuş | İşlev |
|-----|--------|
| P | Pan aracı |
| Z | Zoom aracı |
| W | Windowing aracı |
| A | Annotation aracı |
| S | Seçim aracı |
| R | Görünümü sıfırla |
| 1-6 | CT preset'leri |
| ← / → | Önceki/Sonraki slice |
| Home | İlk slice |
| End | Son slice |
| Delete / Backspace | Seçili annotation'ı sil |
| Esc | Seçimi kaldır / İptal et |


# Örnek Veri

## Kullanılan Dataset: SIIM Medical Images

Bu proje *SIIM Medical Images* dataset'inden sadece test amaçlı örnek görüntüler ile geliştirilmiştir.

*Dataset Linki*: https://www.kaggle.com/datasets/kmader/siim-medical-images

### Projede Kullanılan Veri:
- *Kullanılan Klasör*: dicom_dir (100 DICOM dosyası)
- *Boyut*: ~50-100MB
- *Amaç*: Görüntü açma ve temel işlevleri test etme
- *Not*: Veriler proje repository'sinde yer almamaktadır
