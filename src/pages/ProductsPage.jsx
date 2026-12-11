import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { Copy, Edit2, Plus, Trash2, Upload } from 'lucide-react';
import DataTable from '../components/DataTable';
import { db } from '../firebase/config';
import {
  addRecord,
  deleteRecord,
  subscribeCollection,
  updateRecord,
  uploadImageFile,
} from '../firebase/firestoreService';

export function ProductsListPage() {
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    return subscribeCollection('products', setProducts);
  }, []);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    {
      header: 'Category',
      accessor: 'categoryName',
      render: (r) => <span className="status-pill status-info">{r.categoryName || '-'}</span>,
    },
    {
      header: 'Crop',
      accessor: 'subCategoryName',
      render: (r) => {
        const label = Array.isArray(r.crops) && r.crops.length ? r.crops.join(', ') : r.subCategoryName;
        return label && label !== '-' ? <span className="status-pill status-danger">{label}</span> : '-';
      },
    },
    {
      header: 'Brand',
      accessor: 'brandName',
      render: (r) => <span className="status-pill status-success">{r.brandName || '-'}</span>,
    },
    { header: 'Name (EN)', accessor: 'nameEn', render: (r) => <strong>{r.nameEn}</strong> },
    { header: 'Name (HI)', accessor: 'nameHi' },
    {
      header: 'Tax Category',
      accessor: 'taxCategoryName',
      render: (r) => <span className="status-pill status-pending">{r.taxCategoryName || '-'}</span>,
    },
    {
      header: 'Variant',
      searchable: false,
      render: (r) => (
        <span
          style={{
            display: 'inline-flex',
            width: 26,
            height: 26,
            borderRadius: '50%',
            background: '#4f46e5',
            color: '#fff',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          {(r.variants || []).length}
        </span>
      ),
    },
    {
      header: 'Image',
      searchable: false,
      render: (r) =>
        r.imageUrl ? (
          <img
            src={r.imageUrl}
            alt={r.nameEn}
            style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover' }}
          />
        ) : (
          '-'
        ),
    },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() =>
              updateRecord('products', r.id, {
                status: r.status === 'Active' ? 'Inactive' : 'Active',
              })
            }
          />
          <span className="toggle-slider" />
        </label>
      ),
    },
    {
      header: 'Action',
      searchable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className="btn-icon"
            title="Edit Product"
            onClick={() => navigate(`/products/edit/${r.id}`)}
          >
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            title="Delete Product"
            onClick={() =>
              window.confirm(`Delete product "${r.nameEn}"?`) && deleteRecord('products', r.id)
            }
          >
            <Trash2 size={14} color="#dc2626" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">Products Management</h1>
        <div className="breadcrumb-text">Dashboard / Products</div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header purple-gradient">
          <h3 className="dash-card-title">Products Management</h3>
          <button className="btn btn-light" onClick={() => navigate('/products/add')}>
            <Plus size={15} /> Add New Product
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={products} />
        </div>
      </div>
    </div>
  );
}

const emptyVariant = () => ({
  variantName: '',
  packQty: 1,
  price: '',
  unit: 'Kg',
  stock: '',
  packageIn: 'Bag',
  weight: '',
  length: '',
  width: '',
  height: '',
  otherInfo: '',
});

export function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [taxes, setTaxes] = useState([]);

  const [categoryId, setCategoryId] = useState('');
  const [selectedCropIds, setSelectedCropIds] = useState([]);
  const [brandId, setBrandId] = useState('');
  const [taxCategoryId, setTaxCategoryId] = useState('');
  const [productCode, setProductCode] = useState('');
  const [gstInclude, setGstInclude] = useState(true);
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [rewardAmount, setRewardAmount] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [isTopPick, setIsTopPick] = useState(false);
  const [isLatest, setIsLatest] = useState(true);
  const [variants, setVariants] = useState([emptyVariant()]);
  const [descTab, setDescTab] = useState('hi');
  const [descriptionHi, setDescriptionHi] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeCollection('categories', setCategories);
    const u2 = subscribeCollection('subcategories', setSubcategories);
    const u3 = subscribeCollection('brands', setBrands);
    const u4 = subscribeCollection('taxCategories', setTaxes);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    getDoc(doc(db, 'products', id)).then((snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setCategoryId(d.categoryId || '');
        const cropIds = Array.isArray(d.cropIds) ? [...d.cropIds] : [];
        if (d.subCategoryId && !cropIds.includes(d.subCategoryId)) cropIds.push(d.subCategoryId);
        setSelectedCropIds(cropIds);
        setBrandId(d.brandId || '');
        setTaxCategoryId(d.taxCategoryId || '');
        setProductCode(d.productCode || '');
        setGstInclude(d.gstInclude !== false);
        setNameEn(d.nameEn || '');
        setNameHi(d.nameHi || '');
        setManufacturer(d.manufacturer || '');
        setRewardAmount(String(d.rewardAmount ?? ''));
        setSeoTitle(d.seoTitle || '');
        setImageUrl(d.imageUrl || '');
        setIsTopPick(Boolean(d.isTopPick));
        setIsLatest(Boolean(d.isLatest));
        setVariants(Array.isArray(d.variants) && d.variants.length ? d.variants : [emptyVariant()]);
        setDescriptionHi(d.descriptionHi || '');
        setDescriptionEn(d.descriptionEn || '');
      }
    });
  }, [id, isEdit]);

  const selectedCatName = categories.find((c) => c.id === categoryId)?.nameEn || '';
  const norm = (v) => String(v || '').trim().toLowerCase();
  const docMatchesCategory = (doc) => {
    if (!categoryId) return true;
    const ids = Array.isArray(doc.categoryIds) ? doc.categoryIds : [];
    const names = Array.isArray(doc.categoryNames) ? doc.categoryNames : [];
    if (!ids.length && !names.length && !doc.categoryId && !doc.categoryName) return true;
    return (
      ids.includes(categoryId) ||
      doc.categoryId === categoryId ||
      (selectedCatName && (norm(doc.categoryName) === norm(selectedCatName) || names.some((n) => norm(n) === norm(selectedCatName))))
    );
  };
  const filteredSubs = subcategories.filter(docMatchesCategory);
  const filteredBrands = brands.filter(docMatchesCategory);

  const toggleCrop = (cropId) => {
    setSelectedCropIds((prev) => (prev.includes(cropId) ? prev.filter((x) => x !== cropId) : [...prev, cropId]));
  };

  const updateVariant = (idx, field, value) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)));
  };

  const handleSave = async (statusValue) => {
    if (!nameEn.trim() || !categoryId || !brandId || !taxCategoryId) {
      alert('Category, Brand, Tax Category, and Product Name (EN) are required.');
      return;
    }
    setSaving(true);
    try {
      let finalImg = imageUrl;
      if (imageFile) finalImg = await uploadImageFile(imageFile, 'products');

      const cat = categories.find((c) => c.id === categoryId);
      const selectedCrops = subcategories.filter((s) => selectedCropIds.includes(s.id));
      const cropIdsPayload = selectedCrops.map((s) => s.id);
      const cropNamesPayload = selectedCrops.map((s) => s.nameEn);
      const br = brands.find((b) => b.id === brandId);
      const tx = taxes.find((t) => t.id === taxCategoryId);

      const payload = {
        categoryId,
        categoryName: cat?.nameEn || '',
        subCategoryId: cropIdsPayload[0] || '',
        subCategoryName: cropNamesPayload.length ? cropNamesPayload.join(', ') : '-',
        cropIds: cropIdsPayload,
        crops: cropNamesPayload,
        brandId,
        brandName: br?.nameEn || '-',
        taxCategoryId,
        taxCategoryName: tx?.name || 'GST 18%',
        taxPercent: Number(tx?.taxPercent ?? 18),
        productCode: productCode.trim(),
        gstInclude,
        nameEn: nameEn.trim(),
        nameHi: nameHi.trim() || nameEn.trim(),
        seoTitle: seoTitle.trim(),
        manufacturer: manufacturer.trim(),
        rewardAmount: Number(rewardAmount || 0),
        imageUrl: finalImg,
        isTopPick,
        isLatest,
        variants: variants.map((v) => ({
          ...v,
          packQty: Number(v.packQty || 1),
          price: Number(v.price || 0),
          stock: Number(v.stock || 0),
        })),
        descriptionHi,
        descriptionEn,
        status: statusValue,
      };

      if (isEdit) await updateRecord('products', id, payload);
      else await addRecord('products', payload);

      navigate('/products');
    } catch (err) {
      alert(`Error saving product: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-title-row">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Product' : 'Add Product'}</h1>
          <div className="breadcrumb-text">
            Create and configure product details, variants, pricing, inventory and more.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-light" onClick={() => navigate('/products')}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-light"
            disabled={saving}
            onClick={() => handleSave('Draft')}
          >
            Save Draft
          </button>
          <button
            type="button"
            className="btn btn-green"
            disabled={saving}
            onClick={() => handleSave('Active')}
          >
            ✓ {saving ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </div>

      {/* Step 1: Basic Details */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">1. Basic Details</h3>
        </div>
        <div className="dash-card-body">
          <div className="filter-grid">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-control"
                value={categoryId}
                onChange={(e) => {
                  const nextCatId = e.target.value;
                  setCategoryId(nextCatId);
                  setSelectedCropIds([]);
                  setBrandId('');
                }}
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.nameEn}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Brand *</label>
              <select className="form-control" value={brandId} onChange={(e) => setBrandId(e.target.value)}>
                <option value="">Select Brand</option>
                {(filteredBrands.length ? filteredBrands : brands).map((b) => (
                  <option key={b.id} value={b.id}>{b.nameEn}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Crops (SubCategory)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 8, border: '1px solid #cbd5e1', borderRadius: 8, maxHeight: 110, overflowY: 'auto' }}>
                {(filteredSubs.length ? filteredSubs : subcategories).map((s) => (
                  <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                    <input type="checkbox" checked={selectedCropIds.includes(s.id)} onChange={() => toggleCrop(s.id)} />
                    {s.nameEn}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Tax Category *</label>
              <select className="form-control" value={taxCategoryId} onChange={(e) => setTaxCategoryId(e.target.value)}>
                <option value="">Select Tax Category</option>
                {taxes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Step 2: Product Information */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">2. Product Information</h3>
        </div>
        <div className="dash-card-body">
          <div className="filter-grid">
            <div className="form-group">
              <label className="form-label">Product Code</label>
              <input className="form-control" placeholder="Enter product code" value={productCode} onChange={(e) => setProductCode(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">GST Include *</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`btn ${gstInclude ? 'btn-green' : 'btn-light'}`}
                  style={{ flex: 1 }}
                  onClick={() => setGstInclude(true)}
                >
                  Include
                </button>
                <button
                  type="button"
                  className={`btn ${!gstInclude ? 'btn-green' : 'btn-light'}`}
                  style={{ flex: 1 }}
                  onClick={() => setGstInclude(false)}
                >
                  Exclude
                </button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Name (EN) *</label>
              <input className="form-control" placeholder="Enter English product name" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Name (HI) *</label>
              <input className="form-control" placeholder="हिंदी में उत्पाद का नाम दर्ज करें" value={nameHi} onChange={(e) => setNameHi(e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: Media & Rewards */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">3. Media &amp; Rewards</h3>
        </div>
        <div className="dash-card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
            <div>
              <div className="form-group">
                <label className="form-label">Company / Manufacturer *</label>
                <input className="form-control" placeholder="Enter company or manufacturer" value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Reward Amount</label>
                <input type="number" className="form-control" placeholder="Enter reward points (optional)" value={rewardAmount} onChange={(e) => setRewardAmount(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 18, marginTop: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input type="checkbox" checked={isTopPick} onChange={(e) => setIsTopPick(e.target.checked)} />
                  Top Pick For You
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input type="checkbox" checked={isLatest} onChange={(e) => setIsLatest(e.target.checked)} />
                  Latest Product
                </label>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Product Image</label>
              <div
                style={{
                  border: '2px dashed #cbd5e1',
                  borderRadius: 10,
                  padding: 18,
                  textAlign: 'center',
                  background: '#f8fafc',
                }}
              >
                {imageFile || imageUrl ? (
                  <img
                    src={imageFile ? URL.createObjectURL(imageFile) : imageUrl}
                    alt="Product"
                    style={{ maxHeight: 110, marginBottom: 10, borderRadius: 8 }}
                  />
                ) : null}
                <div>
                  <label className="btn btn-green btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} /> Browse Image
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 4: Product Variants */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">4. Product Variants</h3>
          <button
            type="button"
            className="btn btn-light btn-sm"
            onClick={() => setVariants((v) => [...v, emptyVariant()])}
          >
            + Add Variant
          </button>
        </div>
        <div className="dash-card-body">
          {variants.map((v, idx) => (
            <div
              key={idx}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 14,
                marginBottom: 14,
                background: '#fcfdff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <strong>Variant #{idx + 1}</strong>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => setVariants((prev) => [...prev, { ...v }])}
                  >
                    <Copy size={13} /> Duplicate
                  </button>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <div className="filter-grid">
                <div className="form-group">
                  <label className="form-label">Variant Name</label>
                  <input className="form-control" placeholder="e.g. 1 Kg Pack" value={v.variantName} onChange={(e) => updateVariant(idx, 'variantName', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">No. Bag / Quantity *</label>
                  <input type="number" className="form-control" value={v.packQty} onChange={(e) => updateVariant(idx, 'packQty', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Price (₹) *</label>
                  <input type="number" className="form-control" placeholder="Enter price" value={v.price} onChange={(e) => updateVariant(idx, 'price', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit *</label>
                  <select className="form-control" value={v.unit} onChange={(e) => updateVariant(idx, 'unit', e.target.value)}>
                    <option value="Kg">Kg</option>
                    <option value="25 Kg">25 Kg</option>
                    <option value="Ltr">Ltr</option>
                    <option value="10 Ltr">10 Ltr</option>
                    <option value="ML">ML</option>
                    <option value="Gm">Gm</option>
                    <option value="Pcs">Pcs</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Stock *</label>
                  <input type="number" className="form-control" placeholder="Enter stock" value={v.stock} onChange={(e) => updateVariant(idx, 'stock', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Package In</label>
                  <input className="form-control" placeholder="e.g. Bag / Bottle / Box" value={v.packageIn} onChange={(e) => updateVariant(idx, 'packageIn', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight</label>
                  <input className="form-control" placeholder="e.g. 1.5" value={v.weight} onChange={(e) => updateVariant(idx, 'weight', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Other Info</label>
                  <input className="form-control" placeholder="Any other info" value={v.otherInfo} onChange={(e) => updateVariant(idx, 'otherInfo', e.target.value)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 5: Product Description */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">5. Product Description</h3>
        </div>
        <div className="dash-card-body">
          <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid #e2e8f0', marginBottom: 12, paddingBottom: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${descTab === 'hi' ? 'btn-green' : 'btn-light'}`}
              onClick={() => setDescTab('hi')}
            >
              Hindi Description *
            </button>
            <button
              type="button"
              className={`btn btn-sm ${descTab === 'en' ? 'btn-green' : 'btn-light'}`}
              onClick={() => setDescTab('en')}
            >
              English Description *
            </button>
          </div>
          {descTab === 'hi' ? (
            <textarea
              className="form-control"
              rows={5}
              placeholder="यहाँ विवरण लिखें..."
              value={descriptionHi}
              onChange={(e) => setDescriptionHi(e.target.value)}
            />
          ) : (
            <textarea
              className="form-control"
              rows={5}
              placeholder="Write English product description..."
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
