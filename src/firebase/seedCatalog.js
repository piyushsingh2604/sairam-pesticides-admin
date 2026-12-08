import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './config';

const REAL_CATEGORIES = [
  { nameEn: 'Organic Carbon', nameHi: 'Organic Carbon', hsnCode: '3101', status: 'Active' },
  { nameEn: 'Seeds', nameHi: 'Seeds', hsnCode: '1209', status: 'Active' },
  { nameEn: 'Larvicide', nameHi: 'larvicide', hsnCode: '380891', status: 'Active' },
  { nameEn: 'Fumigation', nameHi: 'Fumigation', hsnCode: '380891', status: 'Active' },
  { nameEn: 'SUCKING PESTS', nameHi: 'SUCKING PESTS', hsnCode: '380891', status: 'Active' },
  { nameEn: 'CHEMICAL', nameHi: 'CHEMICAL', hsnCode: '28092000', status: 'Active' },
  { nameEn: 'KIT', nameHi: 'KIT', hsnCode: '31059090', status: 'Active' },
  { nameEn: 'ZINC', nameHi: 'ZINC', hsnCode: '28332610', status: 'Active' },
  { nameEn: 'SILICON SPREADER / CHIKKO', nameHi: 'SILICON SPREADER / CHIKKO', hsnCode: '3402', status: 'Active' },
  { nameEn: 'HUMIC', nameHi: 'HUMIC', hsnCode: '3105', status: 'Active' },
  { nameEn: 'TONIC', nameHi: 'TONIC', hsnCode: '380893', status: 'Active' },
  { nameEn: 'NUTRIENTS', nameHi: 'NUTRIENTS', hsnCode: '-', status: 'Inactive' },
  { nameEn: 'CROP NUTRITION', nameHi: 'CROP NUTRITION', hsnCode: '3105', status: 'Active' },
  { nameEn: 'CROP PROTECTION', nameHi: 'CROP PROTECTION', hsnCode: '3808', status: 'Active' },
  { nameEn: 'Bactericides', nameHi: 'जीवाणुनाशक', hsnCode: '-', status: 'Inactive' },
];

const REAL_SUBCATEGORIES = [
  { categoryName: 'Seeds', nameEn: 'VIPIN SEEDS', nameHi: 'VIPIN SEEDS' },
  { categoryName: 'Larvicide', nameEn: 'Chemical', nameHi: 'Chemical' },
  { categoryName: 'Larvicide', nameEn: 'Microbial', nameHi: 'Microbial' },
  { categoryName: 'Larvicide', nameEn: 'Biological', nameHi: 'Biological' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Scale Insects', nameHi: 'Scale Insects' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Mealybugs', nameHi: 'Mealybugs' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Leafhoppers', nameHi: 'Leafhoppers' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Whiteflies', nameHi: 'Whiteflies' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Thrips', nameHi: 'Thrips' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Aphids', nameHi: 'Aphids' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Contact Insecticides', nameHi: 'Contact Insecticides' },
  { categoryName: 'SUCKING PESTS', nameEn: 'Sytemic Insecticides', nameHi: 'Sytemic Insecticides' },
  { categoryName: 'CROP PROTECTION', nameEn: 'ALL', nameHi: 'ALL' },
  { categoryName: 'CROP NUTRITION', nameEn: 'MICRO NUTRIENTS', nameHi: 'सूक्ष्म पोषक तत्व' },
  { categoryName: 'CROP NUTRITION', nameEn: 'BIO STIMULANTS', nameHi: 'जैव-उत्तेजक' },
  { categoryName: 'CROP NUTRITION', nameEn: 'BIO FERTILIZERS', nameHi: 'जैव उर्वरक' },
  { categoryName: 'CROP NUTRITION', nameEn: 'WATER SOLUBLE FERTILIZERS', nameHi: 'जल में घुलनशील उर्वरक' },
  { categoryName: 'CROP NUTRITION', nameEn: 'BULK FETILIZERS', nameHi: 'थोक उर्वरक' },
  { categoryName: 'CROP NUTRITION', nameEn: 'ALL FERTILIZERS / SIMULANT / NUTRIENDTS', nameHi: 'ALL FERTILIZERS / SIMULANT / NUTRIENDTS' },
  { categoryName: 'CROP PROTECTION', nameEn: 'ORGANIC', nameHi: 'जैविक' },
  { categoryName: 'CROP PROTECTION', nameEn: 'POST HARVEST', nameHi: 'POST HARVEST' },
  { categoryName: 'CROP PROTECTION', nameEn: 'SEED TREATMENT', nameHi: 'बीज उपचार' },
  { categoryName: 'CROP PROTECTION', nameEn: 'HERBICIDE', nameHi: 'शाकनाशी या खरपतवारनाशक' },
  { categoryName: 'CROP PROTECTION', nameEn: 'FUNGICIDE', nameHi: 'कवकनाशी या फफूंदनाशी' },
  { categoryName: 'CROP PROTECTION', nameEn: 'INSECTICIDE', nameHi: 'कीटनाशक या इल्लीमार' },
];

const REAL_BRANDS = [
  { nameEn: 'Nokira', nameHi: 'Nokira' },
  { nameEn: 'JAI SHRI', nameHi: 'JAI SHRI' },
  { nameEn: 'MAHU KIL', nameHi: 'MAHU KIL' },
  { nameEn: 'HOPER', nameHi: 'HOPER' },
  { nameEn: 'Ganga Seeds', nameHi: 'Ganga Seeds' },
  { nameEn: 'AMINO ACID', nameHi: 'AMINO ACID' },
  { nameEn: 'Seeweed Extract', nameHi: 'Seeweed Extract' },
  { nameEn: 'FULVIC ACID', nameHi: 'FULVIC ACID' },
  { nameEn: 'Organic Carbon', nameHi: 'Organic Carbon' },
  { nameEn: 'VIPIN SEEDS', nameHi: 'VIPIN SEEDS' },
  { nameEn: 'Sindoor', nameHi: 'Sindoor' },
  { nameEn: 'HUMIC PLUS', nameHi: 'HUMIC PLUS' },
];

const REAL_PRODUCTS = [
  {
    categoryName: 'Organic Carbon',
    subCategoryName: '-',
    brandName: 'AMINO ACID',
    taxCategoryName: 'GST 18%',
    taxPercent: 18,
    productCode: 'SR-OC-001',
    gstInclude: true,
    nameEn: 'Amino acid 80% powder',
    nameHi: 'अमीनो एसिड 80% पाउडर',
    manufacturer: 'SaiRam Agro',
    rewardAmount: 25,
    status: 'Active',
    isTopPick: true,
    isLatest: false,
    descriptionEn: 'High purity Amino Acid 80% soluble powder for crop growth.',
    descriptionHi: 'फसल की बेहतर वृद्धि के लिए 80% अमीनो एसिड पाउडर।',
    variants: [
      { variantName: '25 KG (Loose bag)', packQty: 1, price: 3000, unit: '25 Kg', stock: 9700, packageIn: 'Bag', weight: '25', length: '50', width: '40', height: '15', otherInfo: '' },
    ],
  },
  {
    categoryName: 'Organic Carbon',
    subCategoryName: '-',
    brandName: 'FULVIC ACID',
    taxCategoryName: 'GST 18%',
    taxPercent: 18,
    productCode: 'SR-OC-002',
    gstInclude: true,
    nameEn: 'Fulvic acid powder',
    nameHi: 'फुल्विक एसिड पाउडर',
    manufacturer: 'SaiRam Agro',
    rewardAmount: 20,
    status: 'Active',
    isTopPick: false,
    isLatest: true,
    descriptionEn: 'Water soluble Fulvic Acid powder for root development.',
    descriptionHi: 'जड़ों के विकास के लिए घुलनशील फुल्विक एसिड पाउडर।',
    variants: [
      { variantName: '25 KG Bag', packQty: 1, price: 2000, unit: '25 Kg', stock: 450, packageIn: 'Bag', weight: '25', length: '50', width: '40', height: '15', otherInfo: '' },
    ],
  },
  {
    categoryName: 'CROP PROTECTION',
    subCategoryName: 'HERBICIDE',
    brandName: 'Nokira',
    taxCategoryName: 'GST 18%',
    taxPercent: 18,
    productCode: 'SR-CP-003',
    gstInclude: true,
    nameEn: 'NOKIRA',
    nameHi: 'NOKIRA',
    manufacturer: 'Nokira Agro',
    rewardAmount: 15,
    status: 'Active',
    isTopPick: false,
    isLatest: true,
    descriptionEn: 'Effective broad-spectrum herbicide.',
    descriptionHi: 'प्रभावी खरपतवारनाशी।',
    variants: [
      { variantName: '500 ML', packQty: 20, price: 6500, unit: '10 Ltr', stock: 120, packageIn: 'Box', weight: '10', length: '30', width: '25', height: '25', otherInfo: '' },
    ],
  },
  {
    categoryName: 'TONIC',
    subCategoryName: '-',
    brandName: 'Sindoor',
    taxCategoryName: 'GST 18%',
    taxPercent: 18,
    productCode: 'SR-TN-004',
    gstInclude: true,
    nameEn: 'SINDOOR',
    nameHi: 'SINDOOR',
    manufacturer: 'Sindoor Crop Science',
    rewardAmount: 10,
    status: 'Active',
    isTopPick: false,
    isLatest: true,
    descriptionEn: 'Plant growth tonic for flowering and fruiting.',
    descriptionHi: 'फूल और फल बढ़ाने वाला प्लांट टॉनिक।',
    variants: [
      { variantName: '400 ML', packQty: 20, price: 5400, unit: '8 Ltr', stock: 85, packageIn: 'Box', weight: '8', length: '28', width: '24', height: '22', otherInfo: '' },
    ],
  },
  {
    categoryName: 'CROP PROTECTION',
    subCategoryName: 'INSECTICIDE',
    brandName: 'JAI SHRI',
    taxCategoryName: 'GST 18%',
    taxPercent: 18,
    productCode: 'SR-CP-005',
    gstInclude: true,
    nameEn: 'SUPER HITLER (500 ML)',
    nameHi: 'सुपर हिटलर (500 ML)',
    manufacturer: 'Jai Shri Agro',
    rewardAmount: 30,
    status: 'Active',
    isTopPick: true,
    isLatest: false,
    descriptionEn: 'High efficacy insecticide for sucking and chewing pests.',
    descriptionHi: 'रस चूसक और इल्ली कीटों के लिए प्रभावी कीटनाशक।',
    variants: [
      { variantName: '500 ML', packQty: 20, price: 9700, unit: '10 Ltr', stock: 64, packageIn: 'Carton', weight: '11', length: '32', width: '26', height: '28', otherInfo: '' },
    ],
  },
  {
    categoryName: 'HUMIC',
    subCategoryName: '-',
    brandName: 'HUMIC PLUS',
    taxCategoryName: 'GST 18%',
    taxPercent: 18,
    productCode: 'SR-HM-006',
    gstInclude: true,
    nameEn: 'KALA SONA (1BAG 25 KG)',
    nameHi: 'काला सोना (25 KG)',
    manufacturer: 'SaiRam Agro',
    rewardAmount: 25,
    status: 'Active',
    isTopPick: true,
    isLatest: false,
    descriptionEn: 'Potassium Humate 98% granules for soil conditioning.',
    descriptionHi: 'मिट्टी की उर्वरता बढ़ाने के लिए पोटेशियम ह्यूमेट 98%।',
    variants: [
      { variantName: '1 KG', packQty: 25, price: 2500, unit: '25 Kg', stock: 21, packageIn: 'Bag', weight: '25', length: '55', width: '40', height: '16', otherInfo: '' },
    ],
  },
  {
    categoryName: 'ZINC',
    subCategoryName: '-',
    brandName: 'JAI SHRI',
    taxCategoryName: 'GST 18%',
    taxPercent: 18,
    productCode: 'SR-ZN-007',
    gstInclude: true,
    nameEn: 'MONO ZINC (25 KG) BAG',
    nameHi: 'मोनो जिंक (25 KG) बैग',
    manufacturer: 'Jai Shri Agro',
    rewardAmount: 20,
    status: 'Active',
    isTopPick: true,
    isLatest: false,
    descriptionEn: 'Zinc Sulphate Monohydrate 33% for zinc deficiency.',
    descriptionHi: 'जिंक की कमी दूर करने के लिए मोनो जिंक 33%।',
    variants: [
      { variantName: '25 KG', packQty: 1, price: 2450, unit: '25 Kg', stock: 110, packageIn: 'Bag', weight: '25', length: '50', width: '38', height: '15', otherInfo: '' },
    ],
  },
];

export async function seedMasterCatalog() {
  const catSnap = await getDocs(collection(db, 'categories'));
  const existingCats = new Map();
  catSnap.docs.forEach((d) => existingCats.set(d.data().nameEn, d.id));

  for (const cat of REAL_CATEGORIES) {
    if (!existingCats.has(cat.nameEn)) {
      const ref = await addDoc(collection(db, 'categories'), {
        ...cat,
        imageUrl: '',
        subCategoryCount: 0,
        productsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingCats.set(cat.nameEn, ref.id);
    }
  }

  const subSnap = await getDocs(collection(db, 'subcategories'));
  const existingSubs = new Map();
  subSnap.docs.forEach((d) =>
    existingSubs.set(`${d.data().categoryName}::${d.data().nameEn}`, d.id)
  );

  for (const sub of REAL_SUBCATEGORIES) {
    const key = `${sub.categoryName}::${sub.nameEn}`;
    if (!existingSubs.has(key)) {
      const ref = await addDoc(collection(db, 'subcategories'), {
        categoryId: existingCats.get(sub.categoryName) || '',
        categoryName: sub.categoryName,
        nameEn: sub.nameEn,
        nameHi: sub.nameHi,
        imageUrl: '',
        productsCount: 0,
        status: 'Active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingSubs.set(key, ref.id);
    }
  }

  const brandSnap = await getDocs(collection(db, 'brands'));
  const existingBrands = new Map();
  brandSnap.docs.forEach((d) => existingBrands.set(d.data().nameEn, d.id));
  for (const b of REAL_BRANDS) {
    if (!existingBrands.has(b.nameEn)) {
      const ref = await addDoc(collection(db, 'brands'), {
        ...b,
        imageUrl: '',
        productsCount: 0,
        status: 'Active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingBrands.set(b.nameEn, ref.id);
    }
  }

  const taxSnap = await getDocs(collection(db, 'taxCategories'));
  if (taxSnap.empty) {
    await addDoc(collection(db, 'taxCategories'), {
      name: 'GST 18%',
      taxPercent: 18,
      status: 'Active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await addDoc(collection(db, 'taxCategories'), {
      name: 'GST 5%',
      taxPercent: 5,
      status: 'Active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const citySnap = await getDocs(collection(db, 'masterCities'));
  if (citySnap.empty) {
    const cities = [
      { state: 'Madhya Pradesh', cityName: 'Khachrod', pincode: '456224', bigshipServiceable: true },
      { state: 'Madhya Pradesh', cityName: 'Ujjain', pincode: '456001', bigshipServiceable: true },
      { state: 'Madhya Pradesh', cityName: 'Indore', pincode: '452001', bigshipServiceable: true },
      { state: 'Rajasthan', cityName: 'Merta', pincode: '341031', bigshipServiceable: true },
    ];
    for (const c of cities) {
      await addDoc(collection(db, 'masterCities'), {
        ...c,
        status: 'Active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  const prodSnap = await getDocs(collection(db, 'products'));
  if (prodSnap.empty) {
    for (const p of REAL_PRODUCTS) {
      await addDoc(collection(db, 'products'), {
        ...p,
        categoryId: existingCats.get(p.categoryName) || '',
        subCategoryId: existingSubs.get(`${p.categoryName}::${p.subCategoryName}`) || '',
        brandId: existingBrands.get(p.brandName) || '',
        imageUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }
}
