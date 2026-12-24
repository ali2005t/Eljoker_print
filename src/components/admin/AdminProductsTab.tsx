import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  Loader2,
  Palette,
  Pencil,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { IMAGES, PRODUCTS } from '../../data/catalog';
import { useStore } from '../../context/StoreContext';
import { compressOrderImage } from '../../lib/imageUpload';
import {
  deleteProductAdmin,
  saveCategoriesAdmin,
  saveProductAdmin,
  saveProductCostAdmin,
  seedDefaultProductsAdmin,
} from '../../lib/storeService';
import {
  LIMITS,
  buildAllCategories,
  formatEgp,
  formatOptionVariantToken,
  isSafeImageDataUrl,
  parseOptionVariantToken,
  parsePriceInput,
  slugifyProductId,
  type FirestoreProductDoc,
  type ParsedOptionToken,
} from '../../types/store';
import { SafeImage } from '../SafeImage';

interface AdminProductsTabProps {
  products: FirestoreProductDoc[];
  productCosts: Record<string, number>;
  loading: boolean;
  onReload: () => Promise<void>;
  onCostSaved: (productId: string, unitCost: number) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const IMAGE_PRESETS: { label: string; url: string }[] = [
  { label: 'دروع كريستال', url: IMAGES.shieldCrystalSolo },
  { label: 'دروع خشب', url: IMAGES.shieldWoodSolo },
  { label: 'دروع أكريليك', url: IMAGES.shieldAcrylicSolo },
  { label: 'ميداليات ذهبي', url: IMAGES.medalGoldSolo },
  { label: 'أوسكار', url: IMAGES.oscarTrophySolo },
  { label: 'أختام دائرية', url: IMAGES.stampRoundSolo },
  { label: 'فيست برتقالي', url: IMAGES.vestOrangeSolo },
  { label: 'فيست أصفر', url: IMAGES.vestYellowSolo },
  { label: 'فيست كحلي', url: IMAGES.vestNavySolo },
  { label: 'فواتير ودفاتر', url: IMAGES.prodInvoicesSolo },
  { label: 'شهادات تقدير', url: IMAGES.prodCertificatesSolo },
  { label: 'منيوهات', url: IMAGES.prodMenusSolo },
  { label: 'كروت شخصية', url: IMAGES.prodBusinessCardsSolo },
  { label: 'مج أبيض', url: IMAGES.mugWhiteSolo },
  { label: 'مج أسود', url: IMAGES.mugBlackSolo },
  { label: 'ستيكر وبانر', url: IMAGES.prodStickersSolo },
  { label: 'أعلام وستاندات', url: IMAGES.prodFlagsStands },
  { label: 'تيشيرتات ويونيفورم', url: IMAGES.prodMugsTshirts },
];

const COLOR_PRESETS: Array<{ label: string; hex: string }> = [
  { label: 'أسود', hex: '#18181B' },
  { label: 'أبيض', hex: '#F8FAFC' },
  { label: 'برتقالي', hex: '#FF6A13' },
  { label: 'أحمر', hex: '#DC2626' },
  { label: 'كحلي', hex: '#1E3A8A' },
  { label: 'أزرق سماوي', hex: '#0284C7' },
  { label: 'أخضر', hex: '#16A34A' },
  { label: 'أصفر فسفوري', hex: '#EAB308' },
  { label: 'ذهبي', hex: '#D49526' },
  { label: 'فضي', hex: '#94A3B8' },
  { label: 'رمادي', hex: '#52525B' },
  { label: 'وردي / بينك', hex: '#EC4899' },
];

const STYLE_PRESETS = [
  'كريستال',
  'خشب',
  'أكريليك',
  'نحاس',
  'كلاسيك',
  'أوفر سايز',
  'لامع',
  'مط',
  'حفر ليزر',
  'طباعة ألوان',
];

interface ProductFormState {
  isNew: boolean;
  id: string;
  name: string;
  details: string;
  summary: string;
  price: string;
  unitCost: string;
  priceLabel: string;
  imageUrl: string;
  category: string;
  variants: ParsedOptionToken[];
  specsText: string;
  sortOrder: string;
  active: boolean;
}

const EMPTY_FORM: ProductFormState = {
  isNew: true,
  id: '',
  name: '',
  details: '',
  summary: '',
  price: '0',
  unitCost: '0',
  priceLabel: '',
  imageUrl: IMAGES.heroAwards,
  category: 'منتجات الجوكر برنت',
  variants: [],
  specsText: '',
  sortOrder: '1',
  active: true,
};

export function AdminProductsTab({
  products,
  productCosts,
  loading,
  onReload,
  onCostSaved,
  onNotify,
}: AdminProductsTabProps) {
  const { categories: savedCategories } = useStore();
  const [form, setForm] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadedInfo, setUploadedInfo] = useState<{
    fileName: string;
    approxKb: number;
  } | null>(null);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#FF6A13');
  const [newStyleName, setNewStyleName] = useState('');

  // Category manager state
  const [showCatPanel, setShowCatPanel] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');
  const [inlineNewCat, setInlineNewCat] = useState('');
  const [savingCats, setSavingCats] = useState(false);
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatValue, setEditingCatValue] = useState('');
  const [confirmDeleteCat, setConfirmDeleteCat] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('__all__');

  const formRef = useRef<HTMLFormElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allCategories = buildAllCategories(
    savedCategories,
    products.map((p) => p.category)
  );

  const filteredProducts =
    filterCategory === '__all__'
      ? products
      : products.filter(
          (p) => (p.category || 'منتجات الجوكر برنت').trim() === filterCategory
        );

  const handleAddCategory = async (rawName: string, assignToForm = false) => {
    const clean = rawName.trim().slice(0, LIMITS.CATEGORY_MAX);
    if (clean.length < 2) {
      onNotify('اكتب اسم التصنيف (حرفين على الأقل).', true);
      return;
    }
    const existing = allCategories.find(
      (c) => c.toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      if (assignToForm && form) {
        setForm({ ...form, category: existing });
        setInlineNewCat('');
        onNotify(`التصنيف "${existing}" موجود بالفعل وتم اختياره للمنتج.`);
      } else {
        onNotify(`التصنيف "${existing}" موجود بالفعل.`);
      }
      return;
    }
    setSavingCats(true);
    try {
      const next = await saveCategoriesAdmin([...savedCategories, clean]);
      if (assignToForm && form) {
        setForm({ ...form, category: clean });
        setInlineNewCat('');
      } else {
        setNewCatInput('');
      }
      onNotify(`تمت إضافة التصنيف "${clean}" (${next.length} تصنيف محفوظ).`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حفظ التصنيف الجديد.',
        true
      );
    } finally {
      setSavingCats(false);
    }
  };

  const handleRenameCategory = async (oldName: string) => {
    const cleanNew = editingCatValue.trim().slice(0, LIMITS.CATEGORY_MAX);
    if (cleanNew.length < 2) {
      onNotify('اكتب اسمًا صالحًا للتصنيف (حرفين على الأقل).', true);
      return;
    }
    if (cleanNew === oldName) {
      setEditingCat(null);
      return;
    }
    setSavingCats(true);
    try {
      const baseList = allCategories.map((c) => (c === oldName ? cleanNew : c));
      await saveCategoriesAdmin(baseList);

      const toMigrate = products.filter(
        (p) => (p.category || '').trim() === oldName
      );
      for (const item of toMigrate) {
        await saveProductAdmin({
          id: item.id,
          name: item.name,
          details: item.details ?? '',
          summary: item.summary ?? 'منتج من الجوكر برنت',
          price: Number(item.price) || 0,
          priceLabel: item.priceLabel ?? '',
          imageUrl: item.imageUrl ?? '',
          category: cleanNew,
          optionLabels: item.optionLabels ?? [],
          specs: item.specs ?? [],
          sortOrder: Number(item.sortOrder) || 1,
          active: Boolean(item.active),
          isNew: false,
        });
      }
      if (toMigrate.length > 0) await onReload();
      if (form?.category === oldName) {
        setForm({ ...form, category: cleanNew });
      }
      if (filterCategory === oldName) setFilterCategory(cleanNew);
      setEditingCat(null);
      setEditingCatValue('');
      onNotify(
        toMigrate.length > 0
          ? `تم تغيير "${oldName}" إلى "${cleanNew}" وتحديث ${toMigrate.length} منتج.`
          : `تم تغيير "${oldName}" إلى "${cleanNew}".`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر تعديل اسم التصنيف.',
        true
      );
    } finally {
      setSavingCats(false);
    }
  };

  const handleDeleteCategory = async (catName: string) => {
    setSavingCats(true);
    try {
      const nextList = savedCategories.filter((c) => c !== catName);
      await saveCategoriesAdmin(nextList);
      if (filterCategory === catName) setFilterCategory('__all__');
      setConfirmDeleteCat(null);
      onNotify(`تم حذف التصنيف "${catName}" من القائمة.`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر حذف التصنيف.',
        true
      );
    } finally {
      setSavingCats(false);
    }
  };

  const scrollToForm = () => {
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const missingCount = PRODUCTS.filter(
    (p) => !products.some((dbItem) => dbItem.id === p.id)
  ).length;

  const openNewForm = () => {
    setUploadedInfo(null);
    setForm({
      ...EMPTY_FORM,
      sortOrder: String(products.length + 1),
    });
    scrollToForm();
  };

  const openEditForm = (item: FirestoreProductDoc, openPicker = false) => {
    setUploadedInfo(null);
    setForm({
      isNew: false,
      id: item.id,
      name: item.name,
      details: item.details ?? '',
      summary: item.summary ?? '',
      price: String(parsePriceInput(item.price)),
      unitCost: String(productCosts[item.id] ?? 0),
      priceLabel: item.priceLabel ?? '',
      imageUrl: item.imageUrl || IMAGES.heroAwards,
      category: item.category || 'منتجات الجوكر برنت',
      variants: (item.optionLabels ?? [])
        .map((s) => parseOptionVariantToken(s))
        .filter((t) => t.label.length > 0)
        .slice(0, LIMITS.ARRAY_MAX),
      specsText: (item.specs ?? []).join('\n'),
      sortOrder: String(item.sortOrder ?? 1),
      active: Boolean(item.active),
    });
    scrollToForm();
    if (openPicker) {
      window.setTimeout(() => {
        fileInputRef.current?.click();
      }, 150);
    }
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !form) return;

    setUploadingImage(true);
    try {
      const compressed = await compressOrderImage(file, {
        preserveTransparency: true,
        maxDim: 1000,
      });
      setForm((prev) =>
        prev ? { ...prev, imageUrl: compressed.dataUrl } : prev
      );
      setUploadedInfo({
        fileName: compressed.fileName,
        approxKb: compressed.approxKb,
      });
      onNotify(
        `تم تجهيز الصورة (${compressed.approxKb} KB) — اضغط "${form.isNew ? 'إضافة المنتج' : 'حفظ التعديلات'}" لتثبيتها.`
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر رفع أو ضغط الصورة.',
        true
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const added = await seedDefaultProductsAdmin();
      await onReload();
      if (added > 0) {
        onNotify(`تم استيراد ${added} منتج بنجاح لتعديل أسعارهم وتفاصيلهم.`);
      } else {
        onNotify('جميع المنتجات الافتراضية موجودة بالفعل في قاعدة البيانات.');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذّر استيراد المنتجات.',
        true
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const cleanName = form.name.trim();
    const cleanSummary = form.summary.trim();
    if (cleanName.length < 2) {
      onNotify('يرجى كتابة اسم المنتج (حرفين على الأقل).', true);
      return;
    }
    if (cleanSummary.length < 4) {
      onNotify('يرجى كتابة وصف مختصر للمنتج (4 أحرف على الأقل).', true);
      return;
    }

    const finalId = form.isNew
      ? slugifyProductId(form.id.trim() || cleanName, 'prod')
      : form.id;

    const optionLabels = form.variants
      .map((v) => formatOptionVariantToken(v))
      .filter(Boolean)
      .slice(0, LIMITS.ARRAY_MAX);
    const specs = form.specsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, LIMITS.ARRAY_MAX);

    setSaving(true);
    try {
      const cleanSellPrice = parsePriceInput(form.price);
      const cleanUnitCost = parsePriceInput(form.unitCost);
      await saveProductAdmin({
        id: finalId,
        name: cleanName,
        details: form.details.trim(),
        summary: cleanSummary,
        price: cleanSellPrice,
        priceLabel: form.priceLabel.trim(),
        imageUrl: form.imageUrl.trim(),
        category: form.category.trim() || 'منتجات الجوكر برنت',
        optionLabels,
        specs,
        sortOrder: Math.max(0, parseInt(form.sortOrder, 10) || 0),
        active: form.active,
        isNew: form.isNew,
      });

      let costWarning = false;
      try {
        await saveProductCostAdmin(finalId, cleanUnitCost);
        onCostSaved(finalId, cleanUnitCost);
      } catch {
        costWarning = true;
      }

      await onReload();
      setForm(null);
      if (costWarning) {
        onNotify(
          `تم حفظ "${cleanName}" وسعر البيع، لكن تعذّر حفظ التكلفة السرية.`,
          true
        );
      } else {
        onNotify(
          form.isNew ? `تمت إضافة المنتج "${cleanName}"` : `تم تعديل "${cleanName}"`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر حفظ المنتج.', true);
    } finally {
      setSaving(false);
    }
  };

  const addVariantOption = (token: ParsedOptionToken) => {
    if (!form) return;
    const cleanLabel = token.label.trim();
    if (!cleanLabel) return;
    if (form.variants.length >= LIMITS.ARRAY_MAX) {
      onNotify(`الحد الأقصى للخيارات (ألوان + ستايلات) هو ${LIMITS.ARRAY_MAX} خيارات للمنتج.`, true);
      return;
    }
    const alreadyExists = form.variants.some(
      (v) => v.label.trim().toLowerCase() === cleanLabel.toLowerCase()
    );
    if (alreadyExists) {
      onNotify(`الخيار "${cleanLabel}" مضاف بالفعل.`);
      return;
    }
    setForm({
      ...form,
      variants: [
        ...form.variants,
        {
          label: cleanLabel.slice(0, 72),
          colorHex: token.colorHex,
          styleKind: token.styleKind,
        },
      ],
    });
  };

  const removeVariantOption = (idx: number) => {
    if (!form) return;
    setForm({
      ...form,
      variants: form.variants.filter((_, i) => i !== idx),
    });
  };

  const handleToggleActive = async (item: FirestoreProductDoc) => {
    setTogglingId(item.id);
    try {
      await saveProductAdmin({
        id: item.id,
        name: item.name,
        details: item.details ?? '',
        summary: item.summary ?? 'منتج من الجوكر برنت',
        price: Number(item.price) || 0,
        priceLabel: item.priceLabel ?? '',
        imageUrl: item.imageUrl ?? '',
        category: item.category ?? 'منتجات الجوكر برنت',
        optionLabels: item.optionLabels ?? [],
        specs: item.specs ?? [],
        sortOrder: Number(item.sortOrder) || 1,
        active: !item.active,
        isNew: false,
      });
      await onReload();
      onNotify(
        !item.active ? `تم إظهار "${item.name}"` : `تم إخفاء "${item.name}"`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر تحديث الحالة.', true);
    } finally {
      setTogglingId('');
    }
  };

  const handleDelete = async (item: FirestoreProductDoc) => {
    setDeletingId(item.id);
    try {
      await deleteProductAdmin(item.id);
      await onReload();
      setConfirmDeleteId('');
      onNotify(`تم حذف المنتج "${item.name}"`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذّر حذف المنتج.', true);
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-white/60">
          إجمالي المنتجات المسجّلة:{' '}
          <span className="font-extrabold text-white tabular-nums">
            {products.length}
          </span>
        </p>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          {missingCount > 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#141417] border border-[#FF6A13]/45 hover:bg-[#FF6A13]/15 text-xs sm:text-sm font-bold text-[#FF8A3D] transition-colors whitespace-nowrap"
            >
              {seeding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>استيراد المنتجات الافتراضية ({missingCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCatPanel((v) => !v)}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              showCatPanel
                ? 'bg-[#FF6A13]/15 border-[#FF6A13]/55 text-[#FF8A3D]'
                : 'bg-[#141417] border-white/10 hover:border-white/25 text-white/85'
            }`}
          >
            <FolderPlus className="w-4 h-4 text-[#FF6A13]" />
            <span>إدارة التصنيفات ({allCategories.length})</span>
          </button>

          <button
            type="button"
            onClick={openNewForm}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة منتج جديد</span>
          </button>
        </div>
      </div>

      {/* Category Manager Panel */}
      {showCatPanel && (
        <div className="rounded-2xl bg-[#141417] border border-[#FF6A13]/35 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#FF6A13]" />
                <span>تصنيفات المتجر</span>
              </h3>
              <p className="text-xs text-white/55 mt-0.5">
                أضف أي تصنيفات براحتك (مثال: دروع تكريم، أختام، يونيفورم، هدايا شركات) — بتظهر كأزرار تصفية للعملاء تلقائيًا لما يكون عندك تصنيفين أو أكثر.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCatPanel(false)}
              aria-label="إغلاق إدارة التصنيفات"
              className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={LIMITS.CATEGORY_MAX}
              value={newCatInput}
              onChange={(e) => setNewCatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddCategory(newCatInput, false);
                }
              }}
              placeholder="اكتب اسم التصنيف الجديد (مثال: دروع كريستال)"
              className="flex-1 min-w-0 rounded-xl bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none"
            />
            <button
              type="button"
              disabled={savingCats}
              onClick={() => void handleAddCategory(newCatInput, false)}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-50 text-white text-sm font-bold transition-colors shrink-0"
            >
              {savingCats ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>إضافة تصنيف</span>
            </button>
          </div>

          {allCategories.length === 0 ? (
            <p className="text-xs text-white/45 py-2">
              لا توجد تصنيفات مخصصة بعد — اكتب أول تصنيف بالأعلى.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {allCategories.map((cat) => {
                const count = products.filter(
                  (p) => (p.category || '').trim() === cat
                ).length;
                const isEditingThis = editingCat === cat;
                const isSavedCat = savedCategories.includes(cat);

                return (
                  <div
                    key={cat}
                    className="p-3 rounded-xl bg-[#0B0B0D] border border-white/10 flex flex-col gap-2"
                  >
                    {isEditingThis ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={LIMITS.CATEGORY_MAX}
                          value={editingCatValue}
                          onChange={(e) => setEditingCatValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleRenameCategory(cat);
                            }
                          }}
                          className="flex-1 min-w-0 rounded-lg bg-[#141417] border border-[#FF6A13] px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingCats}
                          onClick={() => void handleRenameCategory(cat)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FF6A13] text-white text-[11px] font-bold shrink-0"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="px-2 py-1.5 rounded-lg bg-white/[0.06] text-white/75 text-[11px] font-bold shrink-0"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-white truncate">
                            {cat}
                          </p>
                          <p className="text-[11px] text-white/50 tabular-nums">
                            {count} منتج
                            {!isSavedCat ? ' · مستخدم في منتج' : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCat(cat);
                              setEditingCatValue(cat);
                            }}
                            title="تعديل اسم التصنيف"
                            className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/80"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#FF6A13]" />
                          </button>

                          {isSavedCat && (
                            confirmDeleteCat === cat ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={savingCats}
                                  onClick={() => void handleDeleteCategory(cat)}
                                  className="px-2 py-1 rounded-md bg-rose-600 text-white text-[10px] font-bold"
                                >
                                  تأكيد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCat(null)}
                                  className="px-1.5 py-1 rounded-md bg-white/[0.06] text-white/75 text-[10px] font-bold"
                                >
                                  لا
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCat(cat)}
                                title="حذف التصنيف"
                                className="w-7 h-7 rounded-lg hover:bg-rose-500/15 flex items-center justify-center text-rose-300/75 hover:text-rose-200"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Form */}
      {form && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#141417] border border-[#FF6A13]/45 p-5 sm:p-6 space-y-4 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <h3 className="text-base font-extrabold text-white">
              {form.isNew ? 'إضافة منتج جديد' : `تعديل: ${form.name}`}
            </h3>
            <button
              type="button"
              onClick={() => setForm(null)}
              aria-label="إغلاق النموذج"
              className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                اسم المنتج <span className="text-[#FF6A13]">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.NAME_MAX}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: دروع تكريم كريستال"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                المعرّف بالإنجليزية (Slug)
              </label>
              <input
                type="text"
                dir="ltr"
                disabled={!form.isNew}
                maxLength={LIMITS.ID_MAX}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                placeholder="auto-generated-if-empty"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] disabled:opacity-50 px-3 py-2.5 text-sm text-white outline-none text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                التصنيف
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              >
                {!allCategories.includes(form.category) && form.category && (
                  <option value={form.category} className="bg-[#0B0B0D]">
                    {form.category}
                  </option>
                )}
                <option value="منتجات الجوكر برنت" className="bg-[#0B0B0D]">
                  عام (افتراضي)
                </option>
                {allCategories
                  .filter((c) => c !== 'منتجات الجوكر برنت')
                  .map((cat) => (
                    <option key={cat} value={cat} className="bg-[#0B0B0D]">
                      {cat}
                    </option>
                  ))}
              </select>
              <div className="mt-1.5 flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={LIMITS.CATEGORY_MAX}
                  value={inlineNewCat}
                  onChange={(e) => setInlineNewCat(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddCategory(inlineNewCat, true);
                    }
                  }}
                  placeholder="+ تصنيف جديد سريع"
                  className="flex-1 min-w-0 rounded-lg bg-[#0B0B0D] border border-white/10 focus:border-[#FF6A13] px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/35 outline-none"
                />
                <button
                  type="button"
                  disabled={savingCats || inlineNewCat.trim().length < 2}
                  onClick={() => void handleAddCategory(inlineNewCat, true)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FF6A13]/15 hover:bg-[#FF6A13] disabled:opacity-45 border border-[#FF6A13]/40 text-[11px] font-bold text-[#FF8A3D] hover:text-white transition-colors shrink-0"
                >
                  إضافة
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#FF8A3D] mb-1.5">
                سعر البيع للعميل (ج.م) — 0 عند التواصل
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="مثال: 250"
                className="w-full rounded-lg bg-[#0B0B0D] border border-[#FF6A13]/40 focus:border-[#FF6A13] px-3 py-2.5 text-sm font-bold text-white outline-none tabular-nums text-right"
              />
              <p className="mt-1 text-[11px] font-bold text-white/60 tabular-nums">
                سيظهر للعميل:{' '}
                <span className="text-[#FF8A3D]">
                  {form.priceLabel.trim() || formatEgp(parsePriceInput(form.price))}
                </span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-300/90 mb-1.5">
                سعر التكلفة للقطعة (سري — لا يظهر للعميل)
              </label>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={form.unitCost}
                onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                placeholder="0"
                className="w-full rounded-lg bg-[#0B0B0D] border border-amber-500/30 focus:border-amber-400 px-3 py-2.5 text-sm font-bold text-amber-200 outline-none tabular-nums text-right"
              />
              {parsePriceInput(form.price) > 0 && parsePriceInput(form.unitCost) > 0 && (
                <p
                  className={`mt-1 text-[11px] font-bold tabular-nums ${
                    parsePriceInput(form.price) - parsePriceInput(form.unitCost) < 0
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  ربح القطعة المتوقع:{' '}
                  {new Intl.NumberFormat('ar-EG').format(
                    Math.round(parsePriceInput(form.price) - parsePriceInput(form.unitCost))
                  )}{' '}
                  ج.م
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                نص السعر الاختياري (مثال: يبدأ من 250 ج.م)
              </label>
              <input
                type="text"
                maxLength={LIMITS.PRICE_LABEL_MAX}
                value={form.priceLabel}
                onChange={(e) =>
                  setForm({ ...form, priceLabel: e.target.value })
                }
                placeholder="اتركه فارغًا لعرض السعر الرقمي تلقائيًا"
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-white/75 mb-1.5">
                الترتيب في العرض
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: e.target.value })
                }
                className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/75 mb-1.5">
              سطر مختصر أسفل الاسم
            </label>
            <input
              type="text"
              maxLength={LIMITS.DETAILS_MAX}
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder="مثال: كريستال فاخر مع حفر ليزر وعلبة قطيفة"
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none"
            />
          </div>

          {/* Product Image Upload + Live Preview + URL + Presets */}
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden border border-white/15 bg-[#141417] shrink-0">
                <SafeImage
                  src={form.imageUrl || IMAGES.heroAwards}
                  alt={form.name || 'معاينة صورة المنتج'}
                  className="w-full h-full object-cover"
                />
                {uploadingImage && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-3 w-full">
                <div>
                  <p className="text-sm font-extrabold text-white">
                    صورة المنتج
                  </p>
                  <p className="text-xs text-white/55 mt-0.5">
                    ارفع أي صورة مباشرة من موبايلك أو الكمبيوتر (JPG / PNG /
                    WebP) — هيتم ضغطها تلقائيًا مع الحفاظ على شفافية الصور.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageFileChange}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    {uploadingImage ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>
                      {uploadingImage
                        ? 'جاري تجهيز الصورة...'
                        : 'رفع صورة من الجهاز'}
                    </span>
                  </button>

                  {isSafeImageDataUrl(form.imageUrl) && (
                    <>
                      <span className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold tabular-nums">
                        {uploadedInfo
                          ? `صورة مرفوعة · ${uploadedInfo.approxKb} KB`
                          : 'صورة مرفوعة من جهازك'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedInfo(null);
                          setForm({ ...form, imageUrl: IMAGES.heroAwards });
                        }}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white/75 text-xs font-bold"
                      >
                        رجوع للصورة الافتراضية
                      </button>
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-white/55 mb-1">
                    أو ضع رابط صورة خارجي (https) — اختياري:
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={LIMITS.IMAGE_URL_MAX}
                    value={
                      isSafeImageDataUrl(form.imageUrl) ? '' : form.imageUrl
                    }
                    onChange={(e) => {
                      setUploadedInfo(null);
                      setForm({ ...form, imageUrl: e.target.value });
                    }}
                    placeholder={
                      isSafeImageDataUrl(form.imageUrl)
                        ? 'تم رفع صورة من الجهاز — اكتب رابطًا هنا لاستبدالها'
                        : 'https://example.com/product.jpg'
                    }
                    className="w-full rounded-lg bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs text-white outline-none text-left placeholder:text-white/35"
                  />
                </div>
              </div>
            </div>

            {/* Preset image strip */}
            <div className="pt-3 border-t border-white/[0.07]">
              <p className="text-[11px] font-bold text-white/55 mb-2">
                أو اختر من صور الاستوديو الجاهزة:
              </p>
              <div className="flex flex-wrap gap-2">
                {IMAGE_PRESETS.map((preset) => {
                  const selected = form.imageUrl === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setUploadedInfo(null);
                        setForm({ ...form, imageUrl: preset.url });
                      }}
                      className={`flex items-center gap-2 p-1 pr-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                        selected
                          ? 'border-[#FF6A13] bg-[#FF6A13]/15 text-white'
                          : 'border-white/10 bg-[#141417] text-white/65 hover:border-white/25'
                      }`}
                    >
                      <span>{preset.label}</span>
                      <SafeImage
                        src={preset.url}
                        alt={preset.label}
                        className="w-8 h-6 rounded object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/75 mb-1.5">
              الوصف الكامل للمنتج <span className="text-[#FF6A13]">*</span>
            </label>
            <textarea
              required
              rows={2}
              maxLength={LIMITS.SUMMARY_MAX}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="اكتب وصفًا واضحًا يظهر في صفحة المنتج..."
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2.5 text-sm text-white outline-none resize-none"
            />
          </div>

          {/* Interactive Colors & Styles Builder */}
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#FF6A13]" />
                <p className="text-sm font-extrabold text-white">
                  الألوان والستايلات / الخامات ({form.variants.length}/{LIMITS.ARRAY_MAX})
                </p>
              </div>
              <p className="text-[11px] text-white/50">
                تظهر للعميل داخل صفحة المنتج كأزرار اختيار بألوان حقيقية
              </p>
            </div>

            {/* Active Added Variants */}
            {form.variants.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {form.variants.map((v, idx) => (
                  <div
                    key={`${v.label}-${idx}`}
                    className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg bg-[#141417] border border-white/15 text-xs font-bold text-white"
                  >
                    {v.colorHex ? (
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/50 shrink-0"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[#FF8A3D] shrink-0" />
                    )}
                    <span>{v.label}</span>
                    <span className="text-[10px] text-white/40">
                      {v.styleKind === 'color' || v.colorHex ? 'لون' : 'ستايل'}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeVariantOption(idx)}
                      aria-label={`حذف ${v.label}`}
                      className="w-5 h-5 rounded hover:bg-rose-500/20 text-white/55 hover:text-rose-300 flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/45">
                لم تضف ألوان أو ستايلات بعد — اختر من القوالب السريعة بالأسفل أو اكتب أي خيار مخصص.
              </p>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-white/[0.07]">
              {/* Add Color */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-white/80">إضافة لون</p>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      disabled={form.variants.length >= LIMITS.ARRAY_MAX}
                      onClick={() =>
                        addVariantOption({
                          label: c.label,
                          colorHex: c.hex,
                          styleKind: 'color',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141417] border border-white/10 hover:border-[#FF6A13] disabled:opacity-45 text-[11px] font-bold text-white/85 transition-colors"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    aria-label="اختيار درجة اللون"
                    className="w-10 h-9 rounded-lg bg-[#141417] border border-white/15 cursor-pointer shrink-0 p-0.5"
                  />
                  <input
                    type="text"
                    maxLength={40}
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addVariantOption({
                          label: newColorName,
                          colorHex: newColorHex,
                          styleKind: 'color',
                        });
                        setNewColorName('');
                      }
                    }}
                    placeholder="اسم لون مخصص (مثال: نبيتي)"
                    className="flex-1 min-w-0 rounded-lg bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addVariantOption({
                        label: newColorName,
                        colorHex: newColorHex,
                        styleKind: 'color',
                      });
                      setNewColorName('');
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-xs font-bold shrink-0"
                  >
                    + لون
                  </button>
                </div>
              </div>

              {/* Add Style / Material */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-white/80">
                  إضافة ستايل / خامة / مقاس
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_PRESETS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={form.variants.length >= LIMITS.ARRAY_MAX}
                      onClick={() =>
                        addVariantOption({ label: s, styleKind: 'style' })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#141417] border border-white/10 hover:border-[#FF6A13] disabled:opacity-45 text-[11px] font-bold text-white/85 transition-colors"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    maxLength={40}
                    value={newStyleName}
                    onChange={(e) => setNewStyleName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addVariantOption({
                          label: newStyleName,
                          styleKind: 'style',
                        });
                        setNewStyleName('');
                      }
                    }}
                    placeholder="ستايل أو مقاس (مثال: مقاس XL أو ملكي)"
                    className="flex-1 min-w-0 rounded-lg bg-[#141417] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addVariantOption({
                        label: newStyleName,
                        styleKind: 'style',
                      });
                      setNewStyleName('');
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.1] hover:bg-[#FF6A13] text-white text-xs font-bold shrink-0 transition-colors"
                  >
                    + ستايل
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/75 mb-1.5">
              المميزات والمواصفات (سطر لكل نقطة — حد أقصى 10)
            </label>
            <textarea
              rows={3}
              value={form.specsText}
              onChange={(e) =>
                setForm({ ...form, specsText: e.target.value })
              }
              placeholder={'طباعة عالية الدقة\nمتاح تنفيذ الكميات'}
              className="w-full rounded-lg bg-[#0B0B0D] border border-white/15 focus:border-[#FF6A13] px-3 py-2 text-xs text-white outline-none resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-sm font-bold text-white/85">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="w-4 h-4 accent-[#FF6A13]"
              />
              <span>إظهار المنتج للعملاء في المتجر</span>
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-white/[0.06] text-white/80 text-sm font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{form.isNew ? 'إضافة المنتج' : 'حفظ التعديلات'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* List */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/60">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6A13]" />
          <p className="text-sm font-semibold">جاري تحميل المنتجات...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-2xl bg-[#141417] border border-white/[0.08] space-y-4">
          <p className="text-base font-extrabold text-white">
            قاعدة البيانات لا تحتوي على منتجات مخصصة بعد
          </p>
          <p className="text-sm text-white/60 max-w-md mx-auto">
            المتجر يعرض حاليًا المنتجات الافتراضية تلقائيًا. اضغط على زر
            الاستيراد بالأسفل لنسخ الـ {PRODUCTS.length} منتج هنا وتعديل أسعارهم
            وإضافة منتجات جديدة بسهولة.
          </p>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>استيراد المنتجات الافتراضية الآن</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {allCategories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterCategory('__all__')}
                className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                  filterCategory === '__all__'
                    ? 'bg-[#FF6A13] text-white'
                    : 'bg-[#141417] border border-white/10 text-white/75 hover:border-[#FF6A13]/50'
                }`}
              >
                الكل ({products.length})
              </button>
              {allCategories.map((cat) => {
                const count = products.filter(
                  (p) => (p.category || 'منتجات الجوكر برنت').trim() === cat
                ).length;
                if (count === 0) return null;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(cat)}
                    className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      filterCategory === cat
                        ? 'bg-[#FF6A13] text-white'
                        : 'bg-[#141417] border border-white/10 text-white/75 hover:border-[#FF6A13]/50'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredProducts.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl bg-[#141417] border overflow-hidden flex flex-col ${
                item.active ? 'border-white/10' : 'border-white/5 opacity-70'
              }`}
            >
              <div className="flex gap-3 p-4">
                <button
                  type="button"
                  onClick={() => openEditForm(item, true)}
                  title="تغيير صورة المنتج"
                  aria-label={`تغيير صورة ${item.name}`}
                  className="group relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-white/10 hover:border-[#FF6A13] transition-colors"
                >
                  <SafeImage
                    src={item.imageUrl || IMAGES.heroAwards}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-0.5 text-white text-[10px] font-bold transition-opacity">
                    <ImagePlus className="w-4 h-4 text-[#FF6A13]" />
                    <span>تغيير</span>
                  </span>
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-white truncate">
                      {item.name}
                    </h3>
                    <span className="text-[11px] font-bold text-white/45 tabular-nums">
                      #{item.sortOrder}
                    </span>
                  </div>
                  {item.category && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.06] text-[10px] font-bold text-white/70">
                      <Tag className="w-2.5 h-2.5 text-[#FF6A13]" />
                      <span className="truncate max-w-[140px]">{item.category}</span>
                    </span>
                  )}
                  <p className="text-xs font-extrabold text-[#FF6A13] tabular-nums">
                    {item.priceLabel?.trim() || formatEgp(item.price)}
                  </p>
                  {(productCosts[item.id] ?? 0) > 0 && (
                    <p className="text-[11px] font-bold text-amber-300/85 tabular-nums">
                      التكلفة: {new Intl.NumberFormat('ar-EG').format(Math.round(productCosts[item.id]))} ج.م
                      {item.price > 0 && (
                        <span
                          className={
                            item.price - productCosts[item.id] < 0
                              ? 'text-rose-400 mr-1.5'
                              : 'text-emerald-400 mr-1.5'
                          }
                        >
                          · ربح:{' '}
                          {new Intl.NumberFormat('ar-EG').format(
                            Math.round(item.price - productCosts[item.id])
                          )}{' '}
                          ج.م
                        </span>
                      )}
                    </p>
                  )}
                  <p className="text-[11px] text-white/50 line-clamp-2">
                    {item.details || item.summary}
                  </p>
                </div>
              </div>

              <div className="mt-auto px-4 py-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#FF6A13]" />
                    <span>تعديل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(item, true)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-[#FF6A13]/60 text-xs font-bold text-white/85"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#FF6A13]" />
                    <span>الصورة</span>
                  </button>

                  <button
                    type="button"
                    disabled={togglingId === item.id}
                    onClick={() => handleToggleActive(item)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-white/25 text-xs font-bold text-white/80"
                  >
                    {item.active ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>إخفاء</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        <span>إظهار</span>
                      </>
                    )}
                  </button>
                </div>

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                    >
                      حذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId('')}
                      className="min-h-[32px] px-2 py-1 rounded-lg bg-white/[0.06] text-white/75 text-[11px] font-bold"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`حذف ${item.name}`}
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="w-8 h-8 rounded-lg hover:bg-rose-500/15 text-rose-300/75 hover:text-rose-200 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
