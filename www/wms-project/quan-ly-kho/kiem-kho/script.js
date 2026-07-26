import { supabase } from '../../chung/supabase-config.js';

let allInventoryData = []; 
let filteredData = [];     

// ==========================================
// 1. KÉO DỮ LIỆU TỪ 3 BẢNG VÀ GẮN CẤU HÌNH DB
// ==========================================
async function fetchInventory() {
    const tbody = document.getElementById('inventory-table-body');
    try {
        const [resLoc, resCuroa, resDen] = await Promise.all([
            supabase.from('san_pham_loc').select('oem, ten_sp, ton_cuoi_ky, gioi_han_ton'),
            supabase.from('san_pham_curoa').select('ma_day, so_luong'),
            supabase.from('san_pham_den').select('ma_den, ten_den, so_luong')
        ]);

        if (resLoc.error) throw resLoc.error;
        if (resCuroa.error) throw resCuroa.error;
        if (resDen.error) throw resDen.error;

        // Lưu kèm thông tin bảng và cột để lúc Cập nhật biết đường mà lưu
        const dataLoc = (resLoc.data || []).map(p => ({
            ma_sp: p.oem, ten_sp: p.ten_sp, nganh_hang: 'Bộ Lọc', 
            ton_kho: p.ton_cuoi_ky || 0, gioi_han: p.gioi_han_ton || 10,
            db_table: 'san_pham_loc', db_pk: 'oem', db_stock: 'ton_cuoi_ky'
        }));

        const dataCuroa = (resCuroa.data || []).map(p => ({
            ma_sp: p.ma_day, ten_sp: 'Dây Curoa', nganh_hang: 'Dây Curoa', 
            ton_kho: p.so_luong || 0, gioi_han: 10,
            db_table: 'san_pham_curoa', db_pk: 'ma_day', db_stock: 'so_luong'
        }));

        const dataDen = (resDen.data || []).map(p => ({
            ma_sp: p.ma_den, ten_sp: p.ten_den, nganh_hang: 'Hệ thống Đèn', 
            ton_kho: p.so_luong || 0, gioi_han: 10,
            db_table: 'san_pham_den', db_pk: 'ma_den', db_stock: 'so_luong'
        }));

        allInventoryData = [...dataLoc, ...dataCuroa, ...dataDen];
        filteredData = [...allInventoryData];

        renderInventoryTable();
    } catch (error) {
        console.error("Lỗi:", error);
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: red;">Lỗi tải dữ liệu.</td></tr>`;
    }
}

// ==========================================
// 2. TÌM KIẾM THEO THỜI GIAN THỰC
// ==========================================
document.getElementById('search-inventory').addEventListener('input', (e) => {
    const keyword = e.target.value.toLowerCase().trim();
    filteredData = allInventoryData.filter(p => {
        return (p.ma_sp?.toLowerCase().includes(keyword) || p.ten_sp?.toLowerCase().includes(keyword));
    });
    renderInventoryTable();
});

// ==========================================
// 3. RENDER BẢNG KIỂM ĐẾM
// ==========================================
function renderInventoryTable() {
    const tbody = document.getElementById('inventory-table-body');
    let lowStockCount = 0;

    if (filteredData.length === 0) {
        return tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:20px; color:gray;">Không tìm thấy sản phẩm!</td></tr>`;
    }

    const html = filteredData.map(p => {
        if (p.ton_kho <= p.gioi_han) lowStockCount++;

        return `
        <tr class="row-hover">
            <td>
                <strong style="font-size: 15px;">${p.ma_sp}</strong><br>
                <span class="category-label">${p.nganh_hang}</span>
            </td>
            <td style="font-weight: 500; color: #4b5563;">${p.ten_sp}</td>
            <td style="text-align: center; font-size: 18px; font-weight: bold;">${p.ton_kho}</td>
            
            <td style="text-align: center;">
                <input type="number" class="input-kiem-kho" 
                       placeholder="Nhập..." 
                       min="0"
                       oninput="calcDiff(this, ${p.ton_kho})">
            </td>
            
            <td style="text-align: center;" class="diff-cell">
                <span class="text-gray">-</span>
            </td>
            
            <td style="text-align: center;">
                <button class="btn-update btn-update-row" disabled 
                        onclick="updateStock(this, '${p.ma_sp}')">💾 Cân bằng</button>
            </td>
        </tr>`;
    }).join('');

    tbody.innerHTML = html;
    
    document.getElementById('total-items').textContent = filteredData.length;
    document.getElementById('low-stock-items').textContent = lowStockCount;
}

// ==========================================
// 4. HÀM TÍNH ĐỘ CHÊNH LỆCH (GỌI TỪ HTML)
// ==========================================
window.calcDiff = function(inputElem, systemQty) {
    const actualVal = inputElem.value;
    const row = inputElem.closest('tr');
    const diffCell = row.querySelector('.diff-cell');
    const btn = row.querySelector('.btn-update-row');

    // Nếu xóa rỗng ô nhập -> Tắt nút lưu
    if (actualVal === "") {
        diffCell.innerHTML = `<span class="text-gray">-</span>`;
        btn.disabled = true;
        return;
    }

    const diff = parseInt(actualVal) - systemQty;

    if (diff > 0) {
        diffCell.innerHTML = `<span class="diff-badge diff-thua">↑ Thừa ${Math.abs(diff)}</span>`;
        btn.disabled = false; // Bật nút Cân bằng
    } else if (diff < 0) {
        diffCell.innerHTML = `<span class="diff-badge diff-thieu">↓ Thiếu ${Math.abs(diff)}</span>`;
        btn.disabled = false; // Bật nút Cân bằng
    } else {
        diffCell.innerHTML = `<span class="text-green">✔ Khớp</span>`;
        btn.disabled = true;  // Khớp rồi thì không cần cân bằng
    }
}

// ==========================================
// 5. HÀM LƯU ĐIỀU CHỈNH (CÂN BẰNG KHO)
// ==========================================
window.updateStock = async function(btnElem, ma_sp) {
    const row = btnElem.closest('tr');
    const inputElem = row.querySelector('.input-kiem-kho');
    const newQty = parseInt(inputElem.value);

    // Tìm cấu hình bảng của sản phẩm này
    const p = allInventoryData.find(item => item.ma_sp === ma_sp);
    if (!p) return alert("Không tìm thấy thông tin sản phẩm!");

    if (!confirm(`⚠️ Xác nhận điều chỉnh tồn kho mã ${ma_sp} thành: ${newQty} SP?`)) return;

    btnElem.textContent = "Đang lưu...";
    btnElem.disabled = true;

    try {
        let updatePayload = {};
        updatePayload[p.db_stock] = newQty;

        const { error } = await supabase.from(p.db_table).update(updatePayload).eq(p.db_pk, ma_sp);
        
        if (error) throw error;
        
        // Cập nhật giao diện mà không cần reload trang
        p.ton_kho = newQty;
        row.querySelector('td:nth-child(3)').textContent = newQty; // Ô hệ thống tính
        calcDiff(inputElem, newQty); // Tính lại diff (sẽ hiện "✔ Khớp" và tắt nút)
        
        alert("✅ Đã cân bằng kho thành công!");
        
    } catch (err) {
        console.error("Lỗi cập nhật:", err);
        alert("Lỗi khi lưu dữ liệu lên Supabase.");
        btnElem.textContent = "💾 Cân bằng";
        btnElem.disabled = false;
    }
}

document.addEventListener("DOMContentLoaded", fetchInventory);