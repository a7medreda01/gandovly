import { ActivatedRoute } from '@angular/router';
import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpEventType } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-admin-packages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-packages.component.html',
  styleUrl: './admin-packages.component.scss'
})
export class AdminPackagesComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(NotificationService);

  private readonly api = inject(ApiService);
  stores = signal<any[]>([]);
  selectedTenantId = '1';
  packageStats = signal<any>(null);
  isLoading = signal<boolean>(false);
  isExporting = signal<boolean>(false);
  isImporting = signal<boolean>(false);
  importProgress = signal<number>(0);
  importStage = signal<'idle' | 'uploading' | 'processing'>('idle');
  isReseeding = signal<boolean>(false);
  cleanBeforeImport = signal<boolean>(false);
  showGuideModal = signal<boolean>(false);

  private readonly route = inject(ActivatedRoute);
  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('store');
    if (id && /^\d+$/.test(id)) this.selectedTenantId = id;
    this.api.get<any[]>('admin/tenants').subscribe({ next: stores => this.stores.set(stores) });
    this.loadStats();
  }

  loadStats(): void {
    this.isLoading.set(true);
    this.api.get<any>('admin/tenants/' + this.selectedTenantId + '/stats').subscribe({
      next: res => {
        this.isLoading.set(false);
        if (res) { this.packageStats.set(res);
        }
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  onExportPackage(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);
    this.toast.info('جاري تجهيز وتحزيم ملفات المتجر والوسائط الكاملة... يرجى الانتظار');

    this.adminService.exportStorePackage(this.selectedTenantId).subscribe({
      next: (blob: Blob) => {
        this.isExporting.set(false);
        const store = this.stores().find(s => String(s.id) === String(this.selectedTenantId));
        const slug = store?.slug || this.selectedTenantId;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mecart_${slug}_package.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.toast.success('تم تنزيل حزمة المتجر بنجاح! احتفظ بها كنسخة احتياطية أو قالب للزرع.');
      },
      error: err => {
        this.isExporting.set(false);
        this.toast.error('حدث خطأ أثناء تصدير حزمة المتجر.');
        console.error(err);
      }
    });
  }

  onImportPackage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.zip')) {
      this.toast.error('يرجى اختيار ملف مضغوط بصيغة ZIP (.zip).');
      return;
    }

    const clean = this.cleanBeforeImport();
    const confirmMsg = clean
      ? 'تحذير: لقد اخترت الاستبدال الكامل (Clean Replace)! سيتم حذف الكتالوج والأقسام والفروع والمناطق السابقة وتطبيق الحزمة الجديدة (متاح فقط في حال عدم وجود طلبات). هل تريد المتابعة؟'
      : 'سيتم استيراد الحزمة إلى المتجر المحدد: زرع كامل إذا كان فارغًا، أو دمج وتحديث ذكي إذا كان يحتوي على بيانات بدون حذف الطلبات. هل تريد المتابعة؟';

    if (!confirm(confirmMsg)) {
      input.value = '';
      return;
    }

    this.isImporting.set(true);
    this.importProgress.set(0);
    this.importStage.set('uploading');
    this.toast.info('جاري رفع واستيراد حزمة المتجر وتوزيع الصور في قاعدة البيانات...');

    this.adminService.importStorePackageWithProgress(file, clean, this.selectedTenantId).subscribe({
      next: event => {
        if (event.type === HttpEventType.UploadProgress) {
          const total = event.total || file.size || 1;
          const pct = Math.min(100, Math.round((100 * event.loaded) / total));
          this.importProgress.set(pct);
          if (pct >= 100) {
            this.importStage.set('processing');
          }
          return;
        }
        if (event.type === HttpEventType.Response) {
          const res = event.body;
          this.isImporting.set(false);
          this.importProgress.set(0);
          this.importStage.set('idle');
          input.value = '';
          if (res && res.success) {
            this.toast.success(res.message || 'تم استيراد حزمة المتجر وتطبيقها بنجاح!');
            this.loadStats();
          } else {
            this.toast.error(res?.message || 'فشل استيراد الحزمة.');
          }
        }
      },
      error: err => {
        this.isImporting.set(false);
        this.importProgress.set(0);
        this.importStage.set('idle');
        input.value = '';
        this.toast.error('حدث خطأ أثناء استيراد الحزمة: ' + (err?.error?.message || err.message));
        console.error(err);
      }
    });
  }

  onResetAndReseed(): void {
    if (!confirm('تحذير: هل تريد إعادة تهيئة وحقن قاعدة البيانات بقالب السوبرماركت الافتراضي النظيف؟')) {
      return;
    }

    this.isReseeding.set(true);
    this.toast.info('جاري إعادة تهيئة البيانات وحقن قالب التجزئة النظيف...');

    this.adminService.reseedSampleData().subscribe({
      next: () => {
        this.isReseeding.set(false);
        this.toast.success('تمت إعادة تهيئة البيانات الافتراضية بنجاح!');
        this.loadStats();
      },
      error: err => {
        this.isReseeding.set(false);
        this.toast.error('فشلت عملية إعادة التهيئة.');
        console.error(err);
      }
    });
  }

  toggleGuide(): void {
    this.showGuideModal.set(!this.showGuideModal());
  }
}

