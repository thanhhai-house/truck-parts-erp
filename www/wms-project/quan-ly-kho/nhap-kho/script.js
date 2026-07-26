// IMPORT LÙI 2 CẤP VỀ THƯ MỤC CHUNG
import { supabase } from '../../chung/supabase-config.js';

let currentProducts = []; 

// 1. TẢI DANH SÁCH MÃ SP VÀO DATALIST
async function loadProductsDropdown() {
    try {
        const loaiSp = document.getElementById('nk_loai').value;
        const tableMap = { 'loc': 'san_pham_loc', 'curoa': 'san_pham_curoa', 'den': 'san_pham_den' };
        const pkMap = { 'loc': 'oem', 'curoa': 'ma_day', 'den': 'ma_den' };
        
        const { data, error } = await supabase.from(tableMap[loaiSp]).select('*');
        if (error) throw error;

        currentProducts = data || [];
        
        const datalist = document.getElementById('ma-sp-list');
        datalist.innerHTML = ""; 
        currentProducts.forEach(p => {
            const ma = p[pkMap[loaiSp]];
            const ten = p.ten_sp || p.ten_den || "Dây Curoa";
            datalist.innerHTML += `<option value="${ma}">${ten}</option>`;
        });

        checkProductName();
    } catch (err) {
        console.error("Lỗi tải SP:", err);
        document.getElementById('nk_ten').value = "Lỗi kết nối Supabase!";
    }
}

// 2. ĐIỀN TÊN SẢN PHẨM TỰ ĐỘNG
function checkProductName() {
    const maNhap = document.getElementById('nk_ma').value.trim();
    if (!maNhap) {
        document.getElementById('nk_ten').value = "";
        return;
    }

    const loaiSp = document.getElementById('nk_loai').value;
    const pkMap = { 'loc': 'oem', 'curoa': 'ma_day', 'den': 'ma_den' };
    const sp = currentProducts.find(p => p[pkMap[loaiSp]] === maNhap);
    
    document.getElementById('nk_ten').value = sp ? (sp.ten_sp || sp.ten_den || "Dây Curoa " + maNhap) : "Mã này không tồn tại trong kho";
}

document.getElementById('nk_loai').addEventListener('change', () => {
    document.getElementById('nk_ma').value = "";
    document.getElementById('nk_ten').value = "";
    loadProductsDropdown();
});
document.getElementById('nk_ma').addEventListener('input', checkProductName);

// 3. TẢI LỊCH SỬ NHẬP KHO
async function loadImportHistory() {
    const tbody = document.getElementById('history-table-body');
    try {
        const { data, error } = await supabase.from('nhap_kho').select('*').order('ngay_nhap', { ascending: false }).limit(20);
        if (error) throw error;
        
        if (!data || data.length === 0) {
            return tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 20px; color: gray;">Chưa có giao dịch nhập kho.</td></tr>`;
        }

        tbody.innerHTML = data.map(item => `
            <tr class="row-hover">
                <td style="color:gray; font-size:12px;">${new Date(item.ngay_nhap).toLocaleString('vi-VN')}</td>
                <td style="font-weight:600;">${item.ma_sp} <br><small style="color:gray; font-weight:normal;">${item.ten_sp}</small></td>
                <td class="text-green" style="font-weight:bold;">+${item.so_luong}</td>
                <td style="font-weight:500;">${(item.so_luong * (item.don_gia || 0)).toLocaleString()} đ</td>
            </tr>
        `).join('');
    } catch (err) {
        console.error("Lỗi tải lịch sử:", err);
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:red;">Lỗi tải dữ liệu. Hãy chắc chắn đã tạo bảng nhap_kho.</td></tr>`;
    }
}

// 4. LƯU PHIẾU NHẬP
document.getElementById('form-nhap-kho').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit');
    btn.textContent = "Đang xử lý..."; btn.disabled = true;

    try {
        const loaiSp = document.getElementById('nk_loai').value;
        const maSp = document.getElementById('nk_ma').value.trim();
        const tenSp = document.getElementById('nk_ten').value;
        const soLuong = parseInt(document.getElementById('nk_soluong').value) || 0;
        const donGia = parseFloat(document.getElementById('nk_dongia').value) || 0;
        const ghiChu = document.getElementById('nk_ghichu').value;

        const tableMap = { 'loc': 'san_pham_loc', 'curoa': 'san_pham_curoa', 'den': 'san_pham_den' };
        const pkMap = { 'loc': 'oem', 'curoa': 'ma_day', 'den': 'ma_den' };
        const stockMap = { 'loc': 'ton_cuoi_ky', 'curoa': 'so_luong', 'den': 'so_luong' };

        const spCu = currentProducts.find(p => p[pkMap[loaiSp]] === maSp);
        if (!spCu) {
            alert("⚠️ Lỗi: Mã sản phẩm không tồn tại trong danh mục!");
            btn.textContent = "💾 Lưu Phiếu Nhập"; btn.disabled = false;
            return;
        }

        const { error: errInsert } = await supabase.from('nhap_kho').insert([{
            ma_sp: maSp, ten_sp: tenSp, loai_sp: loaiSp, so_luong: soLuong, don_gia: donGia, ghi_chu: ghiChu
        }]);
        if (errInsert) throw errInsert;

        const tonKhoMoi = (spCu[stockMap[loaiSp]] || 0) + soLuong;
        let updatePayload = { [stockMap[loaiSp]]: tonKhoMoi };
        if (loaiSp === 'loc') updatePayload['nhap_kho'] = (spCu.nhap_kho || 0) + soLuong;

        const { error: errUpdate } = await supabase.from(tableMap[loaiSp]).update(updatePayload).eq(pkMap[loaiSp], maSp);
        if (errUpdate) throw errUpdate;

        alert(`✅ Nhập kho thành công! Đã cộng ${soLuong} SP vào tồn kho.`);
        document.getElementById('form-nhap-kho').reset();
        document.getElementById('nk_loai').value = loaiSp; 
        loadProductsDropdown(); 
        loadImportHistory();

    } catch (err) {
        console.error("Lỗi:", err);
        alert("Lỗi hệ thống: " + err.message);
    }

    btn.textContent = "💾 Lưu Phiếu Nhập"; btn.disabled = false;
});

// Chạy khởi tạo
document.addEventListener("DOMContentLoaded", () => {
    loadProductsDropdown();
    loadImportHistory();
});