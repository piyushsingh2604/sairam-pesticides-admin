import { useEffect, useMemo, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import DataTable from '../components/DataTable';
import {
  addRecord,
  deleteRecord,
  formatTimestamp,
  subscribeCollection,
  updateRecord,
  uploadImageFile,
} from '../firebase/firestoreService';

function SimpleModal({ title, onClose, onSubmit, children, saving }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="modal-body">{children}</div>
          <div className="modal-footer">
            <button type="button" className="btn btn-danger" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CategoryPage() {
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeCollection('categories', setCategories);
    const u2 = subscribeCollection('subcategories', setSubcategories);
    const u3 = subscribeCollection('products', setProducts);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const openAdd = () => {
    setEditing(null);
    setNameEn('');
    setNameHi('');
    setHsnCode('');
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setNameEn(row.nameEn || '');
    setNameHi(row.nameHi || '');
    setHsnCode(row.hsnCode || '');
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = editing?.imageUrl || '';
      if (imageFile) imageUrl = await uploadImageFile(imageFile, 'categories');
      const payload = {
        nameEn: nameEn.trim(),
        nameHi: nameHi.trim() || nameEn.trim(),
        hsnCode: hsnCode.trim() || '-',
        imageUrl,
        status: editing?.status || 'Active',
      };
      if (editing) await updateRecord('categories', editing.id, payload);
      else await addRecord('categories', payload);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Name (EN)', accessor: 'nameEn', render: (r) => <strong>{r.nameEn}</strong> },
    { header: 'नाम (हिन्दी)', accessor: 'nameHi' },
    { header: 'HSN Code', accessor: 'hsnCode' },
    {
      header: 'Image',
      searchable: false,
      render: (r) =>
        r.imageUrl ? (
          <img src={r.imageUrl} alt={r.nameEn} style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover' }} />
        ) : (
          <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
            {(r.nameEn || 'C')[0]}
          </div>
        ),
    },
    {
      header: 'SubCategory',
      searchable: false,
      render: (r) => subcategories.filter((s) => s.categoryName === r.nameEn || s.categoryId === r.id).length,
    },
    {
      header: 'Products',
      searchable: false,
      render: (r) => products.filter((p) => p.categoryName === r.nameEn || p.categoryId === r.id).length,
    },
    { header: 'Updated At', searchable: false, render: (r) => formatTimestamp(r.updatedAt) },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() =>
              updateRecord('categories', r.id, {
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
          <button className="btn-icon" onClick={() => openEdit(r)}>
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            onClick={() => window.confirm(`Delete "${r.nameEn}"?`) && deleteRecord('categories', r.id)}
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
        <h1 className="page-title">Category</h1>
        <div className="breadcrumb-text">Dashboard / Category</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Category</h3>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add New +
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={categories} />
        </div>
      </div>
      {modalOpen && (
        <SimpleModal
          title={editing ? 'Edit Category' : 'Add Category'}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">Category Name (EN) *</label>
            <input className="form-control" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Category Name (HI)</label>
            <input className="form-control" value={nameHi} onChange={(e) => setNameHi(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">HSN Code</label>
            <input className="form-control" value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Image</label>
            <input type="file" accept="image/*" className="form-control" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
          </div>
        </SimpleModal>
      )}
    </div>
  );
}

export function SubCategoryPage() {
  const [subcategories, setSubcategories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [categoryId, setCategoryId] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeCollection('subcategories', setSubcategories);
    const u2 = subscribeCollection('categories', setCategories);
    const u3 = subscribeCollection('products', setProducts);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const openAdd = () => {
    setEditing(null);
    setCategoryId(categories[0]?.id || '');
    setNameEn('');
    setNameHi('');
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setCategoryId(row.categoryId || '');
    setNameEn(row.nameEn || '');
    setNameHi(row.nameHi || '');
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = editing?.imageUrl || '';
      if (imageFile) imageUrl = await uploadImageFile(imageFile, 'subcategories');
      const cat = categories.find((c) => c.id === categoryId);
      const payload = {
        categoryId,
        categoryName: cat?.nameEn || editing?.categoryName || '',
        nameEn: nameEn.trim(),
        nameHi: nameHi.trim() || nameEn.trim(),
        imageUrl,
        status: editing?.status || 'Active',
      };
      if (editing) await updateRecord('subcategories', editing.id, payload);
      else await addRecord('subcategories', payload);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Category', accessor: 'categoryName' },
    { header: 'Name (EN)', accessor: 'nameEn', render: (r) => <strong>{r.nameEn}</strong> },
    { header: 'Name (HI)', accessor: 'nameHi' },
    {
      header: 'Image',
      searchable: false,
      render: (r) =>
        r.imageUrl ? (
          <img src={r.imageUrl} alt={r.nameEn} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
        ) : (
          '-'
        ),
    },
    {
      header: 'Products',
      searchable: false,
      render: (r) => products.filter((p) => p.subCategoryName === r.nameEn || p.subCategoryId === r.id).length,
    },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() =>
              updateRecord('subcategories', r.id, {
                status: r.status === 'Active' ? 'Inactive' : 'Active',
              })
            }
          />
          <span className="toggle-slider" />
        </label>
      ),
    },
    { header: 'Updated At', searchable: false, render: (r) => formatTimestamp(r.updatedAt) },
    {
      header: 'Action',
      searchable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn-icon" onClick={() => openEdit(r)}>
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            onClick={() => window.confirm(`Delete "${r.nameEn}"?`) && deleteRecord('subcategories', r.id)}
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
        <h1 className="page-title">Sub Category</h1>
        <div className="breadcrumb-text">Dashboard / SubCategory</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Sub Category</h3>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add New +
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={subcategories} />
        </div>
      </div>
      {modalOpen && (
        <SimpleModal
          title={editing ? 'Edit Sub Category' : 'Add Sub Category'}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">Parent Category *</label>
            <select className="form-control" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              <option value="">Select Parent Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Sub Category Name (EN) *</label>
            <input className="form-control" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Sub Category Name (HI)</label>
            <input className="form-control" value={nameHi} onChange={(e) => setNameHi(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Image</label>
            <input type="file" accept="image/*" className="form-control" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
          </div>
        </SimpleModal>
      )}
    </div>
  );
}

export function BrandsPage() {
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeCollection('brands', setBrands);
    const u2 = subscribeCollection('products', setProducts);
    return () => {
      u1();
      u2();
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = editing?.imageUrl || '';
      if (imageFile) imageUrl = await uploadImageFile(imageFile, 'brands');
      const payload = {
        nameEn: nameEn.trim(),
        nameHi: nameHi.trim() || nameEn.trim(),
        imageUrl,
        status: editing?.status || 'Active',
      };
      if (editing) await updateRecord('brands', editing.id, payload);
      else await addRecord('brands', payload);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Name (EN)', accessor: 'nameEn', render: (r) => <strong>{r.nameEn}</strong> },
    { header: 'नाम (हिन्दी)', accessor: 'nameHi' },
    {
      header: 'Image',
      searchable: false,
      render: (r) =>
        r.imageUrl ? (
          <img src={r.imageUrl} alt={r.nameEn} style={{ width: 34, height: 34, borderRadius: 6, objectFit: 'cover' }} />
        ) : (
          '-'
        ),
    },
    {
      header: 'Products',
      searchable: false,
      render: (r) => products.filter((p) => p.brandName === r.nameEn || p.brandId === r.id).length,
    },
    { header: 'Updated At', searchable: false, render: (r) => formatTimestamp(r.updatedAt) },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() =>
              updateRecord('brands', r.id, {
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
            onClick={() => {
              setEditing(r);
              setNameEn(r.nameEn || '');
              setNameHi(r.nameHi || '');
              setImageFile(null);
              setModalOpen(true);
            }}
          >
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            onClick={() => window.confirm(`Delete "${r.nameEn}"?`) && deleteRecord('brands', r.id)}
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
        <h1 className="page-title">Brands</h1>
        <div className="breadcrumb-text">Dashboard / Brands</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Brands</h3>
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setNameEn('');
              setNameHi('');
              setImageFile(null);
              setModalOpen(true);
            }}
          >
            <Plus size={15} /> Add Brand +
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={brands} />
        </div>
      </div>
      {modalOpen && (
        <SimpleModal
          title={editing ? 'Edit Brand' : 'Add Brand'}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">Brand Name (EN) *</label>
            <input className="form-control" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Brand Name (HI)</label>
            <input className="form-control" value={nameHi} onChange={(e) => setNameHi(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Brand Image</label>
            <input type="file" accept="image/*" className="form-control" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
          </div>
        </SimpleModal>
      )}
    </div>
  );
}

export function TaxCategoryPage() {
  const [taxes, setTaxes] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [taxPercent, setTaxPercent] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return subscribeCollection('taxCategories', setTaxes);
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        taxPercent: Number(taxPercent || 0),
        status: editing?.status || 'Active',
      };
      if (editing) await updateRecord('taxCategories', editing.id, payload);
      else await addRecord('taxCategories', payload);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
    { header: 'Tax', accessor: 'taxPercent', render: (r) => Number(r.taxPercent || 0).toFixed(2) },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() =>
              updateRecord('taxCategories', r.id, {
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
            onClick={() => {
              setEditing(r);
              setName(r.name || '');
              setTaxPercent(String(r.taxPercent ?? ''));
              setModalOpen(true);
            }}
          >
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            onClick={() => window.confirm(`Delete "${r.name}"?`) && deleteRecord('taxCategories', r.id)}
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
        <h1 className="page-title">Tax Category</h1>
        <div className="breadcrumb-text">Dashboard / Tax Category</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Tax Category</h3>
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setName('');
              setTaxPercent('');
              setModalOpen(true);
            }}
          >
            <Plus size={15} /> Add New +
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={taxes} />
        </div>
      </div>
      {modalOpen && (
        <SimpleModal
          title={editing ? 'Edit Tax Category' : 'Add Tax Category'}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">Name *</label>
            <input className="form-control" placeholder="e.g. GST 18%" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Tax (%) *</label>
            <input type="number" step="0.01" className="form-control" placeholder="18" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} required />
          </div>
        </SimpleModal>
      )}
    </div>
  );
}

export function BannersPage() {
  const [banners, setBanners] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return subscribeCollection('banners', setBanners);
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let finalUrl = imageUrl.trim();
      if (imageFile) finalUrl = await uploadImageFile(imageFile, 'banners');
      await addRecord('banners', {
        title: title.trim() || 'Promo Banner',
        imageUrl: finalUrl,
        status: 'Active',
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    {
      header: 'Image',
      searchable: false,
      render: (r) =>
        r.imageUrl ? (
          <img src={r.imageUrl} alt={r.title} style={{ width: 90, height: 55, objectFit: 'cover', borderRadius: 6 }} />
        ) : (
          '-'
        ),
    },
    { header: 'Title', accessor: 'title' },
    {
      header: 'Action',
      searchable: false,
      render: (r) => (
        <button
          className="btn-icon"
          onClick={() => window.confirm('Delete banner?') && deleteRecord('banners', r.id)}
        >
          <Trash2 size={14} color="#dc2626" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">Banners</h1>
        <div className="breadcrumb-text">Dashboard / Banners</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Banners</h3>
          <button
            className="btn btn-primary"
            onClick={() => {
              setTitle('');
              setImageUrl('');
              setImageFile(null);
              setModalOpen(true);
            }}
          >
            <Plus size={15} /> Add New +
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={banners} />
        </div>
      </div>
      {modalOpen && (
        <SimpleModal
          title="Add Banner"
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">Banner Title</label>
            <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Upload Banner Image</label>
            <input type="file" accept="image/*" className="form-control" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
          </div>
          <div className="form-group">
            <label className="form-label">Or Image URL</label>
            <input className="form-control" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          </div>
        </SimpleModal>
      )}
    </div>
  );
}

export function MasterCityPage() {
  const [cities, setCities] = useState([]);
  const [stateFilter, setStateFilter] = useState('');
  const [citySearch, setCitySearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [stateName, setStateName] = useState('');
  const [cityName, setCityName] = useState('');
  const [pincode, setPincode] = useState('');
  const [bigshipServiceable, setBigshipServiceable] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return subscribeCollection('masterCities', setCities);
  }, []);

  const states = useMemo(
    () => Array.from(new Set(cities.map((c) => c.state).filter(Boolean))),
    [cities]
  );

  const filtered = useMemo(() => {
    return cities.filter((c) => {
      if (stateFilter && c.state !== stateFilter) return false;
      if (citySearch && !(c.cityName || '').toLowerCase().includes(citySearch.toLowerCase()))
        return false;
      return true;
    });
  }, [cities, stateFilter, citySearch]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        state: stateName.trim(),
        cityName: cityName.trim(),
        pincode: pincode.trim(),
        bigshipServiceable,
        status: editing?.status || 'Active',
      };
      if (editing) await updateRecord('masterCities', editing.id, payload);
      else await addRecord('masterCities', payload);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'State', accessor: 'state' },
    { header: 'City Name', accessor: 'cityName', render: (r) => <strong>{r.cityName}</strong> },
    { header: 'Pincode', accessor: 'pincode' },
    { header: 'Updated At', searchable: false, render: (r) => formatTimestamp(r.updatedAt) },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() =>
              updateRecord('masterCities', r.id, {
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
            onClick={() => {
              setEditing(r);
              setStateName(r.state || '');
              setCityName(r.cityName || '');
              setPincode(r.pincode || '');
              setBigshipServiceable(r.bigshipServiceable !== false);
              setModalOpen(true);
            }}
          >
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            onClick={() => window.confirm(`Delete "${r.cityName}"?`) && deleteRecord('masterCities', r.id)}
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
        <h1 className="page-title">Master City</h1>
        <div className="breadcrumb-text">Dashboard / Master City</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Master City</h3>
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setStateName('');
              setCityName('');
              setPincode('');
              setBigshipServiceable(true);
              setModalOpen(true);
            }}
          >
            <Plus size={15} /> Add New City +
          </button>
        </div>
        <div className="dash-card-body">
          <div className="filter-grid">
            <div className="form-group">
              <label className="form-label">Filter by State</label>
              <select className="form-control" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                <option value="">All States</option>
                {states.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Search City Name</label>
              <input className="form-control" placeholder="Enter city name..." value={citySearch} onChange={(e) => setCitySearch(e.target.value)} />
            </div>
          </div>
          <DataTable columns={columns} data={filtered} />
        </div>
      </div>
      {modalOpen && (
        <SimpleModal
          title={editing ? 'Edit City' : 'Add New City'}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">State *</label>
            <input className="form-control" value={stateName} onChange={(e) => setStateName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">City Name *</label>
            <input className="form-control" value={cityName} onChange={(e) => setCityName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Pincode *</label>
            <input className="form-control" value={pincode} onChange={(e) => setPincode(e.target.value)} required />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input type="checkbox" checked={bigshipServiceable} onChange={(e) => setBigshipServiceable(e.target.checked)} />
            BigShip Serviceable Pincode
          </label>
        </SimpleModal>
      )}
    </div>
  );
}
