// IMPORT LÙI 2 CẤP VỀ THƯ MỤC CHUNG
import { supabase } from '../../chung/supabase-config.js';

let currentProducts = []; 

// 1. TẢI DANH SÁCH MÃ SP VÀO DATALIST
async function loadProductsDropdown() {
    try {
        const loaiSp = document.getElementById('xk_loai').value;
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

        checkProductDetails();
    } catch (err) {
        console.error("Lỗi tải SP:", err);
        document.getElementById('xk_ten').value = "Lỗi kết nối Supabase!";
    }
}

// 2. ĐIỀN TÊN VÀ TỒN KHO TỰ ĐỘNG
function checkProductDetails() {
    const maXuat = document.getElementById('xk_ma').value.trim();
    if (!maXuat) {
        document.getElementById('xk_ten').value = "";
        document.getElementById('xk_tonkho').value = "";
        return;
    }

    const loaiSp = document.getElementById('xk_loai').value;
    const pkMap = { 'loc': 'oem', 'curoa': 'ma_day', 'den': 'ma_den' };
    const stockMap = { 'loc': 'ton_cuoi_ky', 'curoa': 'so_luong', 'den': 'so_luong' };
    
    const sp = currentProducts.find(p => p[pkMap[loaiSp]] === maXuat);
    
    if (sp) {
        document.getElementById('xk_ten').value = sp.ten_sp || sp.ten_den || "Dây Curoa " + maXuat;
        document.getElementById('xk_tonkho').value = sp[stockMap[loaiSp]] || 0;
    } else {
        document.getElementById('xk_ten').value = "Mã này không tồn tại trong kho";
        document.getElementById('xk_tonkho').value = "0";
    }
}

document.getElementById('xk_loai').addEventListener('change', () => {
    document.getElementById('xk_ma').value = "";
    document.getElementById('xk_ten').value = "";
    document.getElementById('xk_tonkho').value = "";
    loadProductsDropdown();
});
document.getElementById('xk_ma').addEventListener('input', checkProductDetails);

// 3. TẢI LỊCH SỬ XUẤT KHO
async function loadExportHistory() {
    const tbody = document.getElementById('history-table-body');
    try {
        const { data, error } = await supabase.from('xuat_kho').select('*').order('ngay_xuat', { ascending: false }).limit(20);
        if (error) throw error;
        
        if (!data || data.length === 0) {
            return tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 20px; color: gray;">Chưa có giao dịch xuất kho.</td></tr>`;
        }

        tbody.innerHTML = data.map(item => `
            <tr class="row-hover">
                <td style="color:gray; font-size:12px;">${new Date(item.ngay_xuat).toLocaleString('vi-VN')}</td>
                <td style="font-weight:600;">${item.ma_sp} <br><small style="color:gray; font-weight:normal;">${item.ten_sp}</small></td>
                <td class="text-red" style="font-weight:bold;">-${item.so_luong}</td>
                <td style="font-weight:500;">${(item.so_luong * (item.don_gia || 0)).toLocaleString()} đ</td>
            </tr>
        `).join('');
    } catch (err) {
        console.error("Lỗi tải lịch sử:", err);
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:red;">Lỗi tải dữ liệu. Hãy chắc chắn đã tạo bảng xuat_kho.</td></tr>`;
    }
}

// 4. LƯU PHIẾU XUẤT VÀ TRỪ TỒN KHO
document.getElementById('form-xuat-kho').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit');
    
    const loaiSp = document.getElementById('xk_loai').value;
    const maSp = document.getElementById('xk_ma').value.trim();
    const tenSp = document.getElementById('xk_ten').value;
    const soLuongXuat = parseInt(document.getElementById('xk_soluong').value) || 0;
    const donGia = parseFloat(document.getElementById('xk_dongia').value) || 0;
    const ghiChu = document.getElementById('xk_ghichu').value;

    const tableMap = { 'loc': 'san_pham_loc', 'curoa': 'san_pham_curoa', 'den': 'san_pham_den' };
    const pkMap = { 'loc': 'oem', 'curoa': 'ma_day', 'den': 'ma_den' };
    const stockMap = { 'loc': 'ton_cuoi_ky', 'curoa': 'so_luong', 'den': 'so_luong' };

    const spCu = currentProducts.find(p => p[pkMap[loaiSp]] === maSp);
    if (!spCu) {
        alert("⚠️ Lỗi: Mã sản phẩm không tồn tại trong danh mục!");
        return;
    }

    const tonKhoHienTai = spCu[stockMap[loaiSp]] || 0;
    
    // BẪY LỖI: CHẶN KHÔNG CHO XUẤT ÂM KHO
    if (soLuongXuat > tonKhoHienTai) {
        alert(`❌ Không thể xuất! Số lượng trong kho chỉ còn ${tonKhoHienTai} SP.`);
        return;
    }

    btn.textContent = "Đang xử lý..."; btn.disabled = true;

    try {
        // Ghi vào bảng xuat_kho
        const { error: errInsert } = await supabase.from('xuat_kho').insert([{
            ma_sp: maSp, ten_sp: tenSp, loai_sp: loaiSp, so_luong: soLuongXuat, don_gia: donGia, ghi_chu: ghiChu
        }]);
        if (errInsert) throw errInsert;

        // Cập nhật lại tồn kho (Trừ đi)
        const tonKhoMoi = tonKhoHienTai - soLuongXuat;
        let updatePayload = { [stockMap[loaiSp]]: tonKhoMoi };
        
        // Riêng bảng Bộ Lọc có theo dõi field 'xuat_kho' tổng
        if (loaiSp === 'loc') {
            updatePayload['xuat_kho'] = (spCu.xuat_kho || 0) + soLuongXuat;
        }

        const { error: errUpdate } = await supabase.from(tableMap[loaiSp]).update(updatePayload).eq(pkMap[loaiSp], maSp);
        if (errUpdate) throw errUpdate;

        alert(`✅ Xuất kho thành công! Đã trừ ${soLuongXuat} SP khỏi tồn kho.`);
        document.getElementById('form-xuat-kho').reset();
        document.getElementById('xk_loai').value = loaiSp; 
        document.getElementById('xk_tonkho').value = ""; // Xóa hiển thị tồn kho cũ
        
        loadProductsDropdown(); 
        loadExportHistory();

    } catch (err) {
        console.error("Lỗi:", err);
        alert("Lỗi hệ thống: " + err.message);
    }

    btn.textContent = "📤 Xác nhận Xuất Kho"; btn.disabled = false;
});

// Chạy khởi tạo
document.addEventListener("DOMContentLoaded", () => {
    loadProductsDropdown();
    loadExportHistory();
});