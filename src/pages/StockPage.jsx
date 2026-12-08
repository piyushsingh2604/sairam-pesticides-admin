import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import DataTable from '../components/DataTable';
import { formatTimestamp, subscribeCollection, updateRecord } from '../firebase/firestoreService';

export default function StockPage() {
  const [products, setProducts] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [newStock, setNewStock] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return subscribeCollection('products', setProducts);
  }, []);

  const flatVariants = useMemo(() => {
    const rows = [];
    products.forEach((p) => {
      (p.variants || []).forEach((v, vIdx) => {
        rows.push({
          id: `${p.id}_${vIdx}`,
          productId: p.id,
          variantIndex: vIdx,
          productName: p.nameEn,
          imageUrl: p.imageUrl,
          variantName: v.variantName || '-',
          packQty: v.packQty || 1,
          stock: Number(v.stock || 0),
          updatedAt: p.updatedAt,
          allVariants: p.variants,
        });
      });
    });
    return rows;
  }, [products]);

  const lowStockCount = flatVariants.filter((v) => v.stock > 0 && v.stock <= 10).length;
  const inStockCount = flatVariants.filter((v) => v.stock > 0).length;

  const handleSaveStock = async (e) => {
    e.preventDefault();
    if (!selectedVariant) return;
    setSaving(true);
    try {
      const updatedVariants = selectedVariant.allVariants.map((v, idx) =>
        idx === selectedVariant.variantIndex ? { ...v, stock: Number(newStock || 0) } : v
      );
      await updateRecord('products', selectedVariant.productId, {
        variants: updatedVariants,
      });
      setSelectedVariant(null);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { header: 'S NO.', searchable: false, render: (_, i) => i + 1 },
    {
      header: 'IMAGE',
      searchable: false,
      render: (r) =>
        r.imageUrl ? (
          <img src={r.imageUrl} alt={r.productName} style={{ width: 34, height: 34, borderRadius: 6, objectFit: 'cover' }} />
        ) : (
          '-'
        ),
    },
    { header: 'PRODUCT', accessor: 'productName', render: (r) => <strong>{r.productName}</strong> },
    {
      header: 'VARIANT',
      accessor: 'variantName',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.variantName}</div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Pack: {r.packQty}</div>
        </div>
      ),
    },
    {
      header: 'AVAILABLE STOCK',
      render: (r) => {
        const cls =
          r.stock === 0
            ? 'status-danger'
            : r.stock <= 10
            ? 'status-pending'
            : 'status-success';
        return (
          <button
            className={`status-pill ${cls}`}
            style={{ border: 'none', cursor: 'pointer', minWidth: 46, justifyContent: 'center' }}
            onClick={() => {
              setSelectedVariant(r);
              setNewStock(String(r.stock));
            }}
          >
            {r.stock}
          </button>
        );
      },
    },
    { header: 'UPDATED ON', searchable: false, render: (r) => formatTimestamp(r.updatedAt) },
  ];

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">Stock Management</h1>
      </div>

      <div className="dash-card">
        <div className="dash-card-header teal-gradient">
          <div>
            <h3 className="dash-card-title">Stock Control Center</h3>
            <div style={{ fontSize: 12, opacity: 0.9 }}>
              Track inventory quickly and update variant stock from one place.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(255,255,255,0.16)', padding: '6px 14px', borderRadius: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 10, opacity: 0.85 }}>TOTAL VARIANTS</div>
              <div style={{ fontSize: 17, fontWeight: 800 }}>{flatVariants.length}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.16)', padding: '6px 14px', borderRadius: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 10, opacity: 0.85 }}>LOW STOCK</div>
              <div style={{ fontSize: 17, fontWeight: 800 }}>{lowStockCount}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.16)', padding: '6px 14px', borderRadius: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 10, opacity: 0.85 }}>IN STOCK</div>
              <div style={{ fontSize: 17, fontWeight: 800 }}>{inStockCount}</div>
            </div>
          </div>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={flatVariants} />
        </div>
      </div>

      {selectedVariant && (
        <div className="modal-backdrop" onClick={() => setSelectedVariant(null)}>
          <div className="modal-box modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Update Variant Stock</h3>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Product: {selectedVariant.productName} - Update and save stock values below.
                </div>
              </div>
              <button className="btn-icon" onClick={() => setSelectedVariant(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveStock}>
              <div className="modal-body">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>VARIANT NAME</th>
                      <th>CURRENT STOCK</th>
                      <th>NEW STOCK</th>
                      <th>UPDATED ON</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{selectedVariant.variantName}</td>
                      <td>{selectedVariant.stock}</td>
                      <td>
                        <input
                          type="number"
                          className="form-control"
                          value={newStock}
                          onChange={(e) => setNewStock(e.target.value)}
                          required
                        />
                      </td>
                      <td>{formatTimestamp(selectedVariant.updatedAt)}</td>
                      <td>
                        <button type="submit" className="btn btn-green btn-sm" disabled={saving}>
                          {saving ? 'Saving...' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light" onClick={() => setSelectedVariant(null)}>
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
