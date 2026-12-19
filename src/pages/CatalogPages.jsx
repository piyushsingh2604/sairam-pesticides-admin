import { useEffect, useMemo, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import DataTable from '../components/DataTable';
import {
  addRecord,
  commitBatchUpdates,
  deleteRecord,
  fetchCollectionDocs,
  formatTimestamp,
  subscribeCollection,
  updateRecord,
  uploadImageFile,
} from '../firebase/firestoreService';

const norm = (v) => String(v || '').trim().toLowerCase();

const docMatchesCat = (doc, catId, catName) => {
  const ids = Array.isArray(doc.categoryIds) ? doc.categoryIds : [];
  const names = Array.isArray(doc.categoryNames) ? doc.categoryNames : [];
  const cNorm = norm(catName);
  if (ids.includes(catId) || doc.categoryId === catId) return true;
  if (cNorm && (norm(doc.categoryName) === cNorm || names.some((n) => norm(n) === cNorm))) return true;
  return false;
};

const productMatchesCrop = (prod, cropId, cropName) => {
  const cropIds = Array.isArray(prod.cropIds) ? prod.cropIds : [];
  const crops = Array.isArray(prod.crops) ? prod.crops : [];
  const cNorm = norm(cropName);
  if (cropIds.includes(cropId) || prod.subCategoryId === cropId) return true;
  if (cNorm && crops.some((c) => norm(c) === cNorm)) return true;
  if (cNorm && String(prod.subCategoryName || '').split(',').some((p) => norm(p) === cNorm)) return true;
  return false;
};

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
  const [brands, setBrands] = useState([]);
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
    const u3 = subscribeCollection('brands', setBrands);
    const u4 = subscribeCollection('products', setProducts);
    return () => {
      u1();
      u2();
      u3();
      u4();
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
      if (editing) {
        await updateRecord('categories', editing.id, payload);
        const oldNorm = norm(editing.nameEn);
        const newName = payload.nameEn;
        if (oldNorm !== norm(newName)) {
          const [subs, prods, brs] = await Promise.all([
            fetchCollectionDocs('subcategories'),
            fetchCollectionDocs('products'),
            fetchCollectionDocs('brands'),
          ]);
          const updates = [];
          subs.forEach((s) => {
            if (docMatchesCat(s, editing.id, editing.nameEn)) {
              const ids = Array.isArray(s.categoryIds) ? [...s.categoryIds] : [];
              const names = Array.isArray(s.categoryNames) ? [...s.categoryNames] : [];
              const idxId = ids.indexOf(editing.id);
              const idxName = names.findIndex((n) => norm(n) === oldNorm);
              if (idxId !== -1) names[idxId] = newName;
              else if (idxName !== -1) {
                names[idxName] = newName;
                if (!ids.includes(editing.id)) ids.push(editing.id);
              }
              const patch = { categoryIds: ids, categoryNames: names };
              if (s.categoryId === editing.id || norm(s.categoryName) === oldNorm) {
                patch.categoryId = editing.id;
                patch.categoryName = newName;
              }
              updates.push({ ref: s.ref, data: patch });
            }
          });
          prods.forEach((p) => {
            if (p.categoryId === editing.id || norm(p.categoryName) === oldNorm) {
              updates.push({ ref: p.ref, data: { categoryId: editing.id, categoryName: newName } });
            }
          });
          brs.forEach((b) => {
            const ids = Array.isArray(b.categoryIds) ? [...b.categoryIds] : [];
            const names = Array.isArray(b.categoryNames) ? [...b.categoryNames] : [];
            const idxId = ids.indexOf(editing.id);
            const idxName = names.findIndex((n) => norm(n) === oldNorm);
            if (idxId !== -1 || idxName !== -1) {
              if (idxId !== -1) names[idxId] = newName;
              else if (idxName !== -1) {
                names[idxName] = newName;
                if (!ids.includes(editing.id)) ids.push(editing.id);
              }
              updates.push({ ref: b.ref, data: { categoryIds: ids, categoryNames: names } });
            }
          });
          await commitBatchUpdates(updates);
        }
      } else await addRecord('categories', payload);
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
      header: 'Crops',
      searchable: false,
      render: (r) => subcategories.filter((s) => docMatchesCat(s, r.id, r.nameEn)).length,
    },
    {
      header: 'Brands',
      searchable: false,
      render: (r) => brands.filter((b) => docMatchesCat(b, r.id, r.nameEn)).length,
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
            onClick={() => {
              const linkedSubs = subcategories.filter((s) => docMatchesCat(s, r.id, r.nameEn));
              const linkedBrands = brands.filter((b) => docMatchesCat(b, r.id, r.nameEn));
              const linkedProds = products.filter((p) => p.categoryId === r.id || norm(p.categoryName) === norm(r.nameEn));
              if (linkedSubs.length || linkedBrands.length || linkedProds.length) {
                alert(`Cannot delete "${r.nameEn}": linked to ${linkedSubs.length} crop(s), ${linkedBrands.length} brand(s), and ${linkedProds.length} product(s). Delete or reassign them first.`);
                return;
              }
              if (window.confirm(`Delete "${r.nameEn}"?`)) deleteRecord('categories', r.id);
            }}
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
  const [selectedCatIds, setSelectedCatIds] = useState([]);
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
    setSelectedCatIds(categories[0]?.id ? [categories[0].id] : []);
    setNameEn('');
    setNameHi('');
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    const ids = Array.isArray(row.categoryIds) ? [...row.categoryIds] : [];
    if (row.categoryId && !ids.includes(row.categoryId)) ids.unshift(row.categoryId);
    if (!ids.length && row.categoryName) {
      const match = categories.find((c) => norm(c.nameEn) === norm(row.categoryName));
      if (match) ids.push(match.id);
    }
    setSelectedCatIds(ids);
    setNameEn(row.nameEn || '');
    setNameHi(row.nameHi || '');
    setImageFile(null);
    setModalOpen(true);
  };

  const toggleCat = (id) => {
    setSelectedCatIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (categories.length && !selectedCatIds.length) {
      alert('Please select at least one Linked Category.');
      return;
    }
    setSaving(true);
    try {
      let imageUrl = editing?.imageUrl || '';
      if (imageFile) imageUrl = await uploadImageFile(imageFile, 'subcategories');
      const catNames = selectedCatIds
        .map((id) => categories.find((c) => c.id === id)?.nameEn || '')
        .filter(Boolean);
      const payload = {
        categoryId: selectedCatIds[0] || '',
        categoryName: catNames[0] || editing?.categoryName || '',
        categoryIds: selectedCatIds,
        categoryNames: catNames,
        nameEn: nameEn.trim(),
        nameHi: nameHi.trim() || nameEn.trim(),
        imageUrl,
        status: editing?.status || 'Active',
      };
      if (editing) {
        await updateRecord('subcategories', editing.id, payload);
        const oldNorm = norm(editing.nameEn);
        const prods = await fetchCollectionDocs('products');
        const updates = prods
          .filter((p) => productMatchesCrop(p, editing.id, editing.nameEn))
          .map((p) => {
            const cropIds = Array.isArray(p.cropIds) ? [...p.cropIds] : [];
            const crops = Array.isArray(p.crops) ? [...p.crops] : [];
            const idxId = cropIds.indexOf(editing.id);
            const idxName = crops.findIndex((c) => norm(c) === oldNorm);
            if (idxId !== -1) crops[idxId] = payload.nameEn;
            else if (idxName !== -1) {
              crops[idxName] = payload.nameEn;
              if (!cropIds.includes(editing.id)) cropIds.push(editing.id);
            }
            return {
              ref: p.ref,
              data: {
                cropIds,
                crops,
                subCategoryId: p.subCategoryId === editing.id || norm(p.subCategoryName) === oldNorm ? editing.id : (p.subCategoryId || editing.id),
                subCategoryName: crops.length ? crops.join(', ') : payload.nameEn,
              },
            };
          });
        await commitBatchUpdates(updates);
      } else await addRecord('subcategories', payload);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    {
      header: 'Linked Categories',
      accessor: (r) => (Array.isArray(r.categoryNames) && r.categoryNames.length ? r.categoryNames.join(', ') : r.categoryName || '-'),
    },
    { header: 'Crop Name (EN)', accessor: 'nameEn', render: (r) => <strong>{r.nameEn}</strong> },
    { header: 'Crop Name (HI)', accessor: 'nameHi' },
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
      render: (r) => products.filter((p) => productMatchesCrop(p, r.id, r.nameEn)).length,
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
            onClick={() => {
              const linkedProds = products.filter((p) => productMatchesCrop(p, r.id, r.nameEn));
              if (linkedProds.length) {
                alert(`Cannot delete "${r.nameEn}": linked to ${linkedProds.length} product(s). Delete or reassign them first.`);
                return;
              }
              if (window.confirm(`Delete "${r.nameEn}"?`)) deleteRecord('subcategories', r.id);
            }}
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
        <h1 className="page-title">Crops (SubCategory)</h1>
        <div className="breadcrumb-text">Dashboard / Crops</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Crops (Linked to Categories)</h3>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add Crop +
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={subcategories} />
        </div>
      </div>
      {modalOpen && (
        <SimpleModal
          title={editing ? 'Edit Crop' : 'Add Crop'}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">Linked Categories *</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }}>
              {categories.map((c) => (
                <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12.5, cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectedCatIds.includes(c.id)} onChange={() => toggleCat(c.id)} />
                  {c.nameEn}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Crop Name (EN) *</label>
            <input className="form-control" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Crop Name (HI)</label>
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
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedCatIds, setSelectedCatIds] = useState([]);
  const [nameEn, setNameEn] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeCollection('brands', setBrands);
    const u2 = subscribeCollection('categories', setCategories);
    const u3 = subscribeCollection('products', setProducts);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const toggleCat = (id) => {
    setSelectedCatIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (categories.length && !selectedCatIds.length) {
      alert('Please select at least one Linked Category.');
      return;
    }
    setSaving(true);
    try {
      let imageUrl = editing?.imageUrl || '';
      if (imageFile) imageUrl = await uploadImageFile(imageFile, 'brands');
      const catNames = selectedCatIds
        .map((id) => categories.find((c) => c.id === id)?.nameEn || '')
        .filter(Boolean);
      const payload = {
        nameEn: nameEn.trim(),
        nameHi: nameHi.trim() || nameEn.trim(),
        categoryIds: selectedCatIds,
        categoryNames: catNames,
        imageUrl,
        status: editing?.status || 'Active',
      };
      if (editing) {
        await updateRecord('brands', editing.id, payload);
        const oldNorm = norm(editing.nameEn);
        if (oldNorm !== norm(payload.nameEn)) {
          const prods = await fetchCollectionDocs('products');
          const updates = prods
            .filter((p) => p.brandId === editing.id || norm(p.brandName) === oldNorm)
            .map((p) => ({ ref: p.ref, data: { brandId: editing.id, brandName: payload.nameEn } }));
          await commitBatchUpdates(updates);
        }
      } else await addRecord('brands', payload);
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
      header: 'Linked Categories',
      accessor: (r) => (Array.isArray(r.categoryNames) && r.categoryNames.length ? r.categoryNames.join(', ') : 'All'),
    },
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
              setSelectedCatIds(Array.isArray(r.categoryIds) ? [...r.categoryIds] : []);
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
            onClick={() => {
              const linkedProds = products.filter((p) => p.brandId === r.id || norm(p.brandName) === norm(r.nameEn));
              if (linkedProds.length) {
                alert(`Cannot delete "${r.nameEn}": linked to ${linkedProds.length} product(s). Delete or reassign them first.`);
                return;
              }
              if (window.confirm(`Delete "${r.nameEn}"?`)) deleteRecord('brands', r.id);
            }}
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
              setSelectedCatIds(categories[0]?.id ? [categories[0].id] : []);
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
            <label className="form-label">Linked Categories *</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 8, border: '1px solid #cbd5e1', borderRadius: 8 }}>
              {categories.map((c) => (
                <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12.5, cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectedCatIds.includes(c.id)} onChange={() => toggleCat(c.id)} />
                  {c.nameEn}
                </label>
              ))}
            </div>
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
      if (editing) {
        await updateRecord('taxCategories', editing.id, payload);
        const oldNorm = norm(editing.name);
        const prods = await fetchCollectionDocs('products');
        const updates = prods
          .filter((p) => p.taxCategoryId === editing.id || norm(p.taxCategoryName) === oldNorm)
          .map((p) => ({
            ref: p.ref,
            data: {
              taxCategoryId: editing.id,
              taxCategoryName: payload.name,
              taxPercent: payload.taxPercent,
            },
          }));
        await commitBatchUpdates(updates);
      } else await addRecord('taxCategories', payload);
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
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [crops, setCrops] = useState([]);
  const [products, setProducts] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [mediaType, setMediaType] = useState('image');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [targetType, setTargetType] = useState('none');
  const [targetId, setTargetId] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeCollection('banners', setBanners);
    const u2 = subscribeCollection('categories', setCategories);
    const u3 = subscribeCollection('brands', setBrands);
    const u4 = subscribeCollection('subcategories', setCrops);
    const u5 = subscribeCollection('products', setProducts);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  const targetOptions = useMemo(() => {
    if (targetType === 'category') return categories;
    if (targetType === 'brand') return brands;
    if (targetType === 'crop') return crops;
    if (targetType === 'product') return products;
    return [];
  }, [targetType, categories, brands, crops, products]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let finalUrl = imageUrl.trim();
      if (imageFile) finalUrl = await uploadImageFile(imageFile, 'banners');
      const matched = targetOptions.find((x) => x.id === targetId);
      const targetName = matched ? matched.nameEn || matched.name || '' : '';
      await addRecord('banners', {
        title: title.trim() || 'Promo Banner',
        mediaType,
        mediaUrl: finalUrl,
        imageUrl: mediaType === 'video' ? '' : finalUrl,
        aspectRatio: '16:9',
        targetType,
        targetId: targetType === 'none' || targetType === 'url' ? '' : targetId,
        targetName: targetType === 'none' || targetType === 'url' ? '' : targetName,
        targetUrl: targetType === 'url' ? targetUrl.trim() : '',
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
      header: '16:9 Preview',
      searchable: false,
      render: (r) => {
        const src = r.mediaUrl || r.imageUrl;
        if (r.mediaType === 'video' && src) {
          return <video src={src} style={{ width: 128, aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 6 }} muted />;
        }
        return src ? (
          <img src={src} alt={r.title} style={{ width: 128, aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 6 }} />
        ) : (
          '-'
        );
      },
    },
    { header: 'Title', accessor: 'title' },
    {
      header: 'Type',
      render: (r) => <span className="status-pill status-info">{(r.mediaType || 'image').toUpperCase()} (16:9)</span>,
    },
    {
      header: 'Click Action',
      render: (r) => {
        const tt = r.targetType || 'none';
        if (tt === 'none') return 'None';
        return `${tt.toUpperCase()}: ${r.targetName || r.targetUrl || '-'}`;
      },
    },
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
        <h1 className="page-title">Banners (16:9)</h1>
        <div className="breadcrumb-text">Dashboard / Banners</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Banners</h3>
          <button
            className="btn btn-primary"
            onClick={() => {
              setTitle('');
              setMediaType('image');
              setImageUrl('');
              setImageFile(null);
              setTargetType('none');
              setTargetId('');
              setTargetUrl('');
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
          title="Add 16:9 Banner (Photo / GIF / Video)"
          onClose={() => setModalOpen(false)}
          onSubmit={handleSave}
          saving={saving}
        >
          <div className="form-group">
            <label className="form-label">Banner Title</label>
            <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Media Type (16:9 Ratio)</label>
            <select className="form-control" value={mediaType} onChange={(e) => setMediaType(e.target.value)}>
              <option value="image">Photo (JPG / PNG)</option>
              <option value="gif">Animated GIF</option>
              <option value="video">Video (MP4)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Upload Photo / GIF / Video</label>
            <input
              type="file"
              accept={mediaType === 'video' ? 'video/*' : mediaType === 'gif' ? 'image/gif' : 'image/*'}
              className="form-control"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Or Media URL</label>
            <input className="form-control" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">On Banner Click, Open:</label>
            <select
              className="form-control"
              value={targetType}
              onChange={(e) => {
                setTargetType(e.target.value);
                setTargetId('');
              }}
            >
              <option value="none">No Action</option>
              <option value="category">Category</option>
              <option value="brand">Brand</option>
              <option value="crop">Crop (SubCategory)</option>
              <option value="product">Product</option>
              <option value="url">External Link (URL)</option>
            </select>
          </div>
          {targetType === 'url' && (
            <div className="form-group">
              <label className="form-label">External Link URL</label>
              <input className="form-control" placeholder="https://..." value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} />
            </div>
          )}
          {targetType !== 'none' && targetType !== 'url' && (
            <div className="form-group">
              <label className="form-label">Select Target</label>
              <select className="form-control" value={targetId} onChange={(e) => setTargetId(e.target.value)} required>
                <option value="">Choose...</option>
                {targetOptions.map((o) => (
                  <option key={o.id} value={o.id}>{o.nameEn || o.name || o.id}</option>
                ))}
              </select>
            </div>
          )}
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
            Transport Serviceable Pincode
          </label>
        </SimpleModal>
      )}
    </div>
  );
}
