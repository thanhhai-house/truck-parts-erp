import { supabase } from '../chung/supabase-config.js';
import { fetchDriveImages } from '../chung/drive-api.js';

let currentTab = 'loc'; 
let productsData = [];     
let filteredData = [];     
let driveImagesMap = {}; 
let isEditMode = false;    
let currentEditId = null;  

// ==========================================
// 0. XỬ LÝ ẢNH LINH ĐỘNG "BỌC THÉP" MỌI ĐUÔI FILE
// ==========================================
function getImageUrl(productCode) {
    if (!productCode) return null;
    
    // 1. Chuẩn hóa mã SP trên web: In hoa, xóa sạch mọi khoảng trắng
    const targetCode = productCode.toString().toUpperCase().replace(/\s+/g, '');

    // 2. Quét toàn bộ danh sách ảnh từ Google Drive
    const matchedKey = Object.keys(driveImagesMap).find(key => {
        let cleanKey = key.trim();

        // Cắt bỏ đuôi mở rộng (.png, .webp, .jpg...) nếu có
        const lastDotIndex = cleanKey.lastIndexOf('.');
        if (lastDotIndex > 0) {
            cleanKey = cleanKey.substring(0, lastDotIndex);
        }

        // In hoa và xóa khoảng trắng để giống y xì đúc mã SP
        cleanKey = cleanKey.toUpperCase().replace(/\s+/g, '');

        return cleanKey === targetCode;
    });

    return matchedKey ? driveImagesMap[matchedKey] : null;
}

// ==========================================
// 1. CHUYỂN TAB & RENDER
// ==========================================
function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelector('.tab-btn.active').classList.remove('active');
            e.target.classList.add('active');
            currentTab = e.target.getAttribute('data-tab');
            document.getElementById('search-input').value = ""; 
            fetchProducts(); 
        });
    });
}

// ==========================================
// 2. KÉO DỮ LIỆU & TÌM KIẾM
// ==========================================
async function fetchProducts() {
    const grid = document.getElementById('product-grid');
    grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 20px;">Đang tải dữ liệu...</div>`;

    const tableMap = { 'loc': 'san_pham_loc', 'curoa': 'san_pham_curoa', 'den': 'san_pham_den' };
    const { data, error } = await supabase.from(tableMap[currentTab]).select('*');

    if (error) return alert("Lỗi tải dữ liệu Supabase!");
    
    productsData = data || [];
    filteredData = [...productsData];
    renderGrid();
}

document.getElementById('search-input').addEventListener('input', (e) => {
    const keyword = e.target.value.toLowerCase().trim();
    filteredData = productsData.filter(p => Object.values(p).join(' ').toLowerCase().includes(keyword));
    renderGrid();
});

// ==========================================
// 3. RENDER LƯỚI THẺ OVAL
// ==========================================
function renderGrid() {
    const grid = document.getElementById('product-grid');
    if (filteredData.length === 0) {
        return grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; color:gray;">Không tìm thấy sản phẩm!</div>`;
    }

    grid.innerHTML = filteredData.map(p => {
        let code = (currentTab === 'loc' ? p.oem : (currentTab === 'curoa' ? p.ma_day : p.ma_den)) || '';
        let matchedImgUrl = getImageUrl(code); 
        
        let imgTag = matchedImgUrl ? `<img src="${matchedImgUrl}" class="card-img" alt="${code}">` : `<div class="no-img-card">No Image</div>`;
        let stock = p.ton_cuoi_ky ?? p.so_luong ?? 0;
        let limit = p.gioi_han_ton ?? 10;
        let price = p.gia ? p.gia.toLocaleString() + ' đ' : 'Chưa có giá';

        return `
        <div class="product-card" onclick="openDetail('${code}')">
            ${imgTag}
            <h3 class="card-title">${p.ten_sp || 'Dây Curoa ' + code || p.ten_den}</h3>
            <span class="card-code">${code}</span>
            ${currentTab === 'loc' ? `<p class="card-price">${price}</p>` : ''}
            <p class="card-stock">Tồn kho: <span class="${stock <= limit ? 'stock-danger' : 'stock-safe'}">${stock}</span></p>
        </div>`;
    }).join('');
}

// ==========================================
// 4. CHI TIẾT ĐẦY ĐỦ, XÓA & SỬA
// ==========================================
window.openDetail = function(id) {
    currentEditId = id;
    const p = productsData.find(item => (item.oem === id || item.ma_day === id || item.ma_den === id));
    if (!p) return;

    let matchedImgUrl = getImageUrl(id);
    let imgTag = matchedImgUrl ? `<img src="${matchedImgUrl}" style="width:140px; height:140px; border-radius:50%; object-fit:cover; display:block; margin: 0 auto 15px; border:2px solid #e5e7eb; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">` : '';

    let html = `${imgTag}`;
    for (const [key, value] of Object.entries(p)) {
        if (key === 'id' || key === 'canh_bao') continue; 
        html += `<p><strong>${key.toUpperCase()}:</strong> ${value !== null && value !== '' ? value : '-'}</p>`;
    }

    document.getElementById('detail-content').innerHTML = html;
    document.getElementById('detail-modal').classList.remove('hidden');
}

document.getElementById('btn-delete-product').addEventListener('click', async () => {
    if(!confirm(`⚠️ Bạn có chắc chắn muốn XÓA VĨNH VIỄN sản phẩm: ${currentEditId}?`)) return;
    const tableMap = { 'loc': 'san_pham_loc', 'curoa': 'san_pham_curoa', 'den': 'san_pham_den' };
    const pkMap = { 'loc': 'oem', 'curoa': 'ma_day', 'den': 'ma_den' };
    const { error } = await supabase.from(tableMap[currentTab]).delete().eq(pkMap[currentTab], currentEditId);
    
    if (error) alert("Lỗi khi xóa!");
    else { document.getElementById('detail-modal').classList.add('hidden'); fetchProducts(); }
});

// ==========================================
// 5. MODAL FORM & XỬ LÝ LƯU
// ==========================================
function openFormModal(isEdit = false) {
    isEditMode = isEdit;
    document.getElementById('modal-title').textContent = isEditMode ? `Cập nhật SP: ${currentEditId}` : "Thêm sản phẩm mới";
    const formFields = document.getElementById('dynamic-form-fields');

    if (currentTab === 'loc') {
        formFields.innerHTML = `
            <div class="form-group"><label>Mã OEM (*)</label><input type="text" id="p_oem" required ${isEdit ? 'disabled' : ''}></div>
            <div class="form-group"><label>Tên sản phẩm (*)</label><input type="text" id="p_ten" required></div>
            <div class="form-group"><label>Thương hiệu & Phân loại</label><div style="display:flex; gap:10px;"><input type="text" id="p_thuonghieu" placeholder="Thương hiệu" style="width:50%;"><input type="text" id="p_phanloai" placeholder="Gió, Nhớt..." style="width:50%;"></div></div>
            <div class="form-group"><label>Động cơ & Trạng thái</label><div style="display:flex; gap:10px;"><input type="text" id="p_dongco" placeholder="Động cơ" style="width:50%;"><input type="text" id="p_trangthai" value="Đang kinh doanh" style="width:50%;"></div></div>
            <div class="form-group"><label>Quy cách (Ren/Sin/Cao)</label><div style="display:flex; gap:5px;"><input type="text" id="p_ren" placeholder="Ren"><input type="text" id="p_sin" placeholder="Sin"><input type="text" id="p_cao" placeholder="Cao"></div></div>
            <div class="form-group"><label>Giá & Cảnh báo tồn</label><div style="display:flex; gap:5px;"><input type="number" id="p_gia" placeholder="Giá VNĐ"><input type="number" id="p_gioihan" value="10"></div></div>
            <div class="form-group full-width"><label>Ghi chú</label><textarea id="p_ghichu" rows="2"></textarea></div>
        `;
    } else if (currentTab === 'curoa') {
        formFields.innerHTML = `
            <div class="form-group full-width"><label>Mã Dây (*)</label><input type="text" id="c_ma" required ${isEdit ? 'disabled' : ''}></div>
            <div class="form-group"><label>Chu vi</label><input type="number" step="0.1" id="c_chuvi"></div>
            <div class="form-group"><label>Bề ngang</label><input type="number" step="0.1" id="c_bengang"></div>
            <div class="form-group full-width"><label>Ghi chú</label><textarea id="c_ghichu" rows="2"></textarea></div>
        `;
    } else if (currentTab === 'den') {
        formFields.innerHTML = `
            <div class="form-group"><label>Mã Đèn (*)</label><input type="text" id="d_ma" required ${isEdit ? 'disabled' : ''}></div>
            <div class="form-group"><label>Tên Đèn (*)</label><input type="text" id="d_ten" required></div>
            <div class="form-group full-width"><label>Màu sắc</label><input type="text" id="d_mau"></div>
            <div class="form-group full-width"><label>Ghi chú</label><textarea id="d_ghichu" rows="2"></textarea></div>
        `;
    }

    if (isEditMode) {
        const p = productsData.find(item => item.oem === currentEditId || item.ma_day === currentEditId || item.ma_den === currentEditId);
        if (currentTab === 'loc') {
            document.getElementById('p_oem').value = p.oem || ''; document.getElementById('p_ten').value = p.ten_sp || ''; document.getElementById('p_thuonghieu').value = p.thuong_hieu || ''; document.getElementById('p_phanloai').value = p.phan_loai || ''; document.getElementById('p_dongco').value = p.dong_co || ''; document.getElementById('p_trangthai').value = p.trang_thai || ''; document.getElementById('p_ren').value = p.kich_co_ren || ''; document.getElementById('p_sin').value = p.vong_sin_ngoai || ''; document.getElementById('p_cao').value = p.chieu_cao || ''; document.getElementById('p_gia').value = p.gia || 0; document.getElementById('p_gioihan').value = p.gioi_han_ton || 10; document.getElementById('p_ghichu').value = p.ghi_chu || '';
        } else if (currentTab === 'curoa') {
            document.getElementById('c_ma').value = p.ma_day || ''; document.getElementById('c_chuvi').value = p.chu_vi || 0; document.getElementById('c_bengang').value = p.be_ngang || 0; document.getElementById('c_ghichu').value = p.ghi_chu || '';
        } else {
            document.getElementById('d_ma').value = p.ma_den || ''; document.getElementById('d_ten').value = p.ten_den || ''; document.getElementById('d_mau').value = p.mau_den || ''; document.getElementById('d_ghichu').value = p.ghi_chu || '';
        }
    } else {
        document.getElementById('add-product-form').reset();
    }
    document.getElementById('product-modal').classList.remove('hidden');
}

document.getElementById('btn-add-product').addEventListener('click', () => openFormModal(false));
document.getElementById('btn-edit-product').addEventListener('click', () => { document.getElementById('detail-modal').classList.add('hidden'); openFormModal(true); });
document.getElementById('btn-close-modal').addEventListener('click', () => document.getElementById('product-modal').classList.add('hidden'));
document.getElementById('btn-cancel').addEventListener('click', () => document.getElementById('product-modal').classList.add('hidden'));

document.getElementById('add-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnSubmit = document.getElementById('btn-submit');
    btnSubmit.textContent = "Đang lưu..."; btnSubmit.disabled = true;

    const tableMap = { 'loc': 'san_pham_loc', 'curoa': 'san_pham_curoa', 'den': 'san_pham_den' };
    const pkMap = { 'loc': 'oem', 'curoa': 'ma_day', 'den': 'ma_den' };
    let payload = {};

    if (currentTab === 'loc') {
        payload = {
            oem: document.getElementById('p_oem').value, ten_sp: document.getElementById('p_ten').value, thuong_hieu: document.getElementById('p_thuonghieu').value, phan_loai: document.getElementById('p_phanloai').value, dong_co: document.getElementById('p_dongco').value, trang_thai: document.getElementById('p_trangthai').value, kich_co_ren: document.getElementById('p_ren').value, vong_sin_ngoai: document.getElementById('p_sin').value, chieu_cao: document.getElementById('p_cao').value, gia: parseFloat(document.getElementById('p_gia').value) || 0, gioi_han_ton: parseInt(document.getElementById('p_gioihan').value) || 10, ghi_chu: document.getElementById('p_ghichu').value
        };
        if(!isEditMode) Object.assign(payload, { ton_dau_ky: 0, nhap_kho: 0, xuat_kho: 0, ton_cuoi_ky: 0 }); 
    } else if (currentTab === 'curoa') {
        payload = { ma_day: document.getElementById('c_ma').value, chu_vi: parseFloat(document.getElementById('c_chuvi').value) || 0, be_ngang: parseFloat(document.getElementById('c_bengang').value) || 0, ghi_chu: document.getElementById('c_ghichu').value };
        if(!isEditMode) payload.so_luong = 0;
    } else if (currentTab === 'den') {
        payload = { ma_den: document.getElementById('d_ma').value, ten_den: document.getElementById('d_ten').value, mau_den: document.getElementById('d_mau').value, ghi_chu: document.getElementById('d_ghichu').value };
        if(!isEditMode) payload.so_luong = 0;
    }

    let errorObj;
    if (isEditMode) {
        const { error } = await supabase.from(tableMap[currentTab]).update(payload).eq(pkMap[currentTab], currentEditId);
        errorObj = error;
    } else {
        const { error } = await supabase.from(tableMap[currentTab]).insert([payload]);
        errorObj = error;
    }

    btnSubmit.textContent = "Lưu sản phẩm"; btnSubmit.disabled = false;

    if (errorObj) alert("Lỗi khi lưu! Chi tiết: " + errorObj.message);
    else { document.getElementById('product-modal').classList.add('hidden'); fetchProducts(); }
});

document.addEventListener("DOMContentLoaded", async () => {
    setupTabs();
    const grid = document.getElementById('product-grid');
    grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center;">Đang đồng bộ hình ảnh từ Google Drive...</div>`;
    driveImagesMap = await fetchDriveImages(); 
    fetchProducts();
});